import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkspaceFile } from '../server/workspaceFile.js'
import { createRemoteWorkspace } from '../src/plans/remoteWorkspace.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { createTeamStore } from '../src/team/teamStore.js'

const tick = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms))

const workspaceText = (rows = [{ t: 0, chr: 'zan', skill: 'z13' }], active = null) => JSON.stringify({
  version: 1, active, plans: [], draft: { input: { version: 1, rows }, source: null },
})

test('工作区存档按版本递增写入，坏档与超限拒收且不留半成品', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ww-workspace-'))
  const store = createWorkspaceFile(dir)
  assert.deepEqual(await store.read(), { version: 0, updatedAt: null, data: null })

  const first = workspaceText()
  assert.equal((await store.write(first)).version, 1)
  const saved = await store.read()
  assert.equal(saved.version, 1)
  assert.equal(saved.data, first)
  assert.ok(Number.isFinite(Date.parse(saved.updatedAt)))

  for (const bad of ['{', JSON.stringify({ version: 1, active: null, plans: [] }), '']) {
    await assert.rejects(store.write(bad), cause => cause.status === 400)
  }
  assert.equal((await store.read()).data, first, '坏档不能覆盖原存档')

  await store.write(workspaceText([{ t: 1, chr: 'zan', skill: 'z11' }]))
  await assert.rejects(store.write('x'.repeat(2 * 1024 * 1024 + 1)), cause => cause.status === 413)
  assert.equal((await store.read()).version, 2, '超限请求不推进版本')
  const history = await readdir(join(dir, 'history'))
  assert.deepEqual(history, ['000001.json'], '只保留被替换的上一版')
  assert.equal(JSON.parse(await readFile(join(dir, 'history', '000001.json'), 'utf8')).data, first)
})

test('并发保存串行化，版本号不重复且最终档可解析', async () => {
  const store = createWorkspaceFile(await mkdtemp(join(tmpdir(), 'ww-workspace-')))
  const results = await Promise.all(Array.from({ length: 6 }, (_, i) =>
    store.write(workspaceText([{ t: i, chr: 'zan', skill: 'z13' }]))))
  assert.deepEqual(results.map(item => item.version), [1, 2, 3, 4, 5, 6])
  const saved = await store.read()
  assert.equal(saved.version, 6)
  assert.equal(JSON.parse(saved.data).draft.input.rows[0].t, 5)
})

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body })

function fakeServer(initial = { version: 0, data: null }) {
  const state = { ...initial }
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? 'GET', body: init.body })
    if (url.endsWith('/api/meta')) return reply(200, { version: state.version, updatedAt: null })
    if (init.method === 'PUT') {
      const payload = JSON.parse(init.body)
      // 与服务端一致：baseVersion 对不上时拒绝，模拟另一端已写入。
      if (Number.isInteger(payload.baseVersion) && payload.baseVersion !== state.version) {
        return reply(409, { error: '另一端已更新，保存已取消', version: state.version })
      }
      state.data = payload.data
      state.version += 1
      return reply(200, { version: state.version, updatedAt: null })
    }
    return reply(200, { version: state.version, updatedAt: null, data: state.data })
  }
  return { state, calls, fetchImpl }
}

test('远端适配器载入版本、去抖保存并轮询到新版本即上报', async t => {
  const server = fakeServer({ version: 3, data: workspaceText() })
  const remote = createRemoteWorkspace({ fetchImpl: server.fetchImpl, debounce: 5, interval: 10 })
  t.after(() => remote.stop())
  assert.equal((await remote.load()).version, 3)
  assert.equal(remote.version, 3)

  remote.save('a').catch(() => {})
  await remote.save('b')
  const puts = server.calls.filter(call => call.method === 'PUT')
  assert.equal(puts.length, 1, '两次连续保存只发一次请求')
  assert.equal(JSON.parse(puts[0].body).data, 'b')
  assert.equal(remote.version, 4)

  const seen = []
  remote.watch(version => seen.push(version))
  server.state.version += 1
  await tick(40)
  remote.stop()
  assert.deepEqual(seen, [5])

  const offline = createRemoteWorkspace({ fetchImpl: async () => { throw new Error('网络断开') }, debounce: 5 })
  await assert.rejects(offline.load(), /网络断开/)
  await assert.rejects(offline.save('x'), /网络断开/)
})

test('局域网存档载入后接管工作区，另一端更新自动载入且不回推', async t => {
  const source = createTeamStore()
  const author = createPlanStore(source, () => null)
  author.saveAs('电脑方案')
  const saved = JSON.stringify({
    version: 1, active: author.active.value, plans: author.plans.value,
    draft: { input: source.current.value.input, source: null },
  })

  const server = fakeServer({ version: 1, data: saved })
  const remote = createRemoteWorkspace({ fetchImpl: server.fetchImpl, debounce: 5, interval: 20 })
  t.after(() => remote.stop())
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => null, remote)
  await tick(10)
  assert.equal(workspace.active.value, '电脑方案')
  assert.equal(workspace.status.value, '已连接局域网存档')
  assert.equal(Math.round(team.current.value.result.total), Math.round(source.current.value.result.total))
  assert.equal(server.calls.filter(call => call.method === 'PUT').length, 0, '载入不算写回')

  // 另一端修改了方案名，本端应载入并保持只读回放，不再写回服务端。
  const next = JSON.parse(saved)
  next.plans = next.plans.map(plan => ({ ...plan, name: '手机版方案' }))
  next.active = '手机版方案'
  server.state.data = JSON.stringify(next)
  server.state.version += 1
  await tick(30)
  assert.equal(workspace.active.value, '手机版方案')
  assert.equal(workspace.status.value, '已载入另一端的编辑')
  assert.equal(server.calls.filter(call => call.method === 'PUT').length, 0, '载入另一端的编辑不回推')

  // 本端继续编辑时才会写回，内容包含当前方案。
  workspace.saveAs('本机方案')
  await tick(20)
  const puts = server.calls.filter(call => call.method === 'PUT')
  assert.equal(puts.length, 1)
  assert.match(JSON.parse(puts[0].body).data, /本机方案/)
  remote.stop()
})

test('局域网不可用时保留本地保存并提示，不影响既有方案', async () => {
  const remote = createRemoteWorkspace({ fetchImpl: async () => { throw new Error('拒绝连接') }, debounce: 5 })
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => null, remote)
  await tick(10)
  assert.equal(workspace.status.value, '局域网存档不可用，使用本地保存')
  workspace.saveAs('离线方案')
  assert.equal(workspace.active.value, '离线方案')
  assert.match(workspace.exportFile(), /离线方案/)
})

test('本地存储写失败时保存状态判失败，不再静默丢改动', async () => {
  const quota = () => ({ getItem: () => null, setItem: () => { throw Object.assign(new Error('满'), { name: 'QuotaExceededError' }) } })
  const team = createTeamStore()
  const workspace = createPlanStore(team, quota)
  workspace.saveAs('配额方案')
  assert.equal(workspace.saveState.value, 'failed')
  assert.match(workspace.lastError.value, /QuotaExceededError/)
  assert.match(workspace.status.value, /写入失败/)
  assert.equal(workspace.savedAt.value, null)

  // 存储整体不可用时同样判失败，保存按钮也不会给出"已保存"的假象。
  const blocked = createPlanStore(createTeamStore(), () => { throw new Error('不可用') })
  assert.equal(blocked.saveState.value, 'failed')
  await blocked.saveNow()
  assert.equal(blocked.saveState.value, 'failed')
})

test('局域网断连时禁止上传，避免用本地旧档覆盖另一端', async t => {
  const server = fakeServer({ version: 4, data: workspaceText() })
  let online = false
  const remote = createRemoteWorkspace({
    fetchImpl: async (...args) => {
      if (!online) throw new Error('网络不可达')
      return server.fetchImpl(...args)
    },
    debounce: 5, interval: 1000,
  })
  t.after(() => remote.stop())
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => null, remote)
  await tick(10)
  assert.equal(workspace.syncState.value, 'offline')
  workspace.saveAs('断连方案')
  await tick(20)
  assert.equal(server.calls.filter(call => call.method === 'PUT').length, 0, '断连时一次都不许上传')
  assert.equal(server.state.version, 4, '服务端存档保持原样')
  online = true
  workspace.retryRemote()
  await tick(40)
  assert.equal(workspace.syncState.value, 'online')
})

test('另一端已写入时本次保存返回冲突且不覆盖，手动保存立即上传', async t => {
  const server = fakeServer({ version: 1, data: workspaceText() })
  const remote = createRemoteWorkspace({ fetchImpl: server.fetchImpl, debounce: 2000, interval: 1000 })
  t.after(() => remote.stop())
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => null, remote)
  await tick(10)
  assert.equal(workspace.syncState.value, 'online')

  // 模拟电脑端先写入一版：版本推进后，本机的 baseVersion 已过期。
  server.state.data = workspaceText([{ t: 5, chr: 'zan', skill: 'z13' }])
  server.state.version = 2
  const ok = await workspace.saveNow()
  assert.equal(ok, false)
  assert.equal(workspace.syncState.value, 'conflict')
  assert.match(workspace.lastError.value, /未覆盖/)
  assert.equal(server.state.version, 2, '冲突时远端版本不变')
  assert.equal(JSON.parse(server.state.data).draft.input.rows[0].t, 5, '远端内容未被覆盖')

  // 手动保存绕过去抖：2 秒去抖没到，但 saveNow 已经发出请求。
  assert.ok(server.calls.filter(call => call.method === 'PUT').length >= 1)
})