import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { nextTick } from 'vue'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { normalizeAxisTiming } from '../src/rotation/axisTiming.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { storageKey } from '../src/plans/planFile.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

function memory() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}

function boot(storage) {
  const team = createTeamStore()
  return { team, workspace: createPlanStore(team, () => storage), rotation: createRotationStore(team) }
}

test('命名、自动保存与恢复保持完整计算快照，方案互不串改', () => {
  const disk = memory()
  const first = boot(disk)
  const { team, workspace, rotation } = first
  const initialRows = team.current.value.input.rows.length
  workspace.saveAs('  样本 A  ')
  team.changeLoadout('jin', 'chain', 3)
  assert.equal(rotation.appendSkill('jin', 'a1'), true)
  const expected = team.current.value
  assert.equal(expected.input.rows.length, initialRows + 1)
  assert.notEqual(expected.result.total, createTeamStore().current.value.result.total)
  workspace.rename('配装 A')
  assert.equal(workspace.active.value, '配装 A')
  assert.throws(() => workspace.saveAs('配装 A'), /已存在/)
  const reopened = boot(disk)
  assert.equal(reopened.workspace.active.value, '配装 A')
  assert.deepEqual(reopened.team.current.value, expected)
  reopened.workspace.saveAs('配装 B')
  reopened.team.changeLoadout('jin', 'chain', 0)
  assert.notEqual(reopened.team.current.value.result.total, expected.result.total)
  assert.equal(reopened.workspace.open('配装 A'), true)
  assert.deepEqual(reopened.team.current.value, expected)
  assert.equal(reopened.workspace.selectPreset('plan_zanfei'), true)
  const preset = reopened.team.current.value
  // ★ default-full-resources（2026-12-10）：同上（赞妮余烬满值）
  // ★ B0（2026-12-11 · W-12）：赞菲光 2,483,901 → **2,496,994**（菲比 祈愿 120/福音 60 + 生成点搬到 z11/e11）
  assert.equal(Math.round(preset.result.total), 2496994)
  const draft = boot(disk)
  assert.equal(draft.workspace.active.value, null)
  assert.deepEqual(draft.team.current.value, preset)
  assert.equal(draft.workspace.plans.value.length, 2)
})

test('基准轴卡来源和运行参数可跨独立工作区导出再导入', () => {
  const from = boot(memory())
  const card = new URL('../../_scripts/baseline/rotations/守岸人@c3.json', import.meta.url)
  assert.equal(from.workspace.importFile(readFileSync(card, 'utf8'), '守岸人@c3.json'), true)
  from.workspace.saveAs('守岸人三链')
  assert.equal(from.rotation.appendSkill('shou', from.team.current.value.members[0].skills[0].id), true)
  const expected = from.team.current.value
  const file = from.workspace.exportFile()
  const to = boot(memory())
  to.workspace.saveAs('守岸人三链')
  const previous = to.team.current.value
  assert.equal(to.workspace.importFile(`\uFEFF${file}`, '方案.json'), true)
  assert.equal(to.workspace.source.value, '守岸人@c3.json')
  assert.equal(to.workspace.active.value, '守岸人三链 (2)')
  assert.deepEqual(to.team.current.value, expected)
  assert.throws(() => to.workspace.importFile(file.replace('ww-ui-v2-plan/1', 'ww-ui-v2-plan/2'), '坏档'), /支持/)
  assert.equal(to.workspace.importFile(file.replaceAll('守岸人', '无效角色'), '计算失败.json'), false)
  assert.deepEqual(to.team.current.value, expected)
  assert.equal(to.workspace.active.value, '守岸人三链 (2)')
  assert.equal(to.workspace.open('守岸人三链'), true)
  assert.deepEqual(to.team.current.value, previous)
})

test('新建空白方案先保存当前草稿，保留全部非轴设置且不覆盖原草稿', () => {
  const writes = []
  const values = new Map()
  const disk = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { writes.push(value); values.set(key, value) },
  }
  const { team, workspace, rotation } = boot(disk)
  team.changeLoadout('jin', 'chain', 3)
  rotation.appendSkill('jin', 'a1')
  team.applyAxisTiming({ practicalDuration: 99, loopStart: 2, loopEnd: 8 })
  const before = team.current.value
  const { rows, axisTiming, loopSegments, ...settings } = before.input
  const writesBefore = writes.length
  assert.ok(rows.length > 0)
  assert.equal(workspace.newBlank(), true)
  assert.equal(writes.length, writesBefore + 2, '必须先另存旧草稿，再保存空白草稿')
  const backupWrite = JSON.parse(writes[writesBefore])
  assert.equal(backupWrite.active, '草稿备份')
  assert.equal(backupWrite.plans.length, 1)
  assert.ok(backupWrite.plans[0].input.rows.length > 0, '旧草稿必须作为可恢复自建方案落盘')
  assert.deepEqual(JSON.parse(writes[writesBefore + 1]).draft.input.rows, [])
  assert.equal(workspace.active.value, null)
  assert.equal(workspace.source.value, null)
  assert.equal(workspace.plans.value.length, 1)
  assert.equal(workspace.plans.value[0].name, '草稿备份')
  assert.deepEqual(workspace.plans.value[0].input.rows, rows)
  assert.deepEqual(team.current.value.input.rows, [])
  assert.deepEqual(team.current.value.input, { ...settings, rows: [] })
  assert.notEqual(team.current.value.input.loadout, before.input.loadout, '空白方案不得与原方案共享嵌套配装对象')
  assert.equal(team.current.value.input.axisTiming, undefined, '空白方案不带旧时间轴，读取时恢复默认')
  assert.equal(normalizeAxisTiming(team.current.value.input).practicalDuration, 120)
  const reopened = boot(disk)
  assert.equal(reopened.workspace.active.value, null)
  assert.deepEqual(reopened.team.current.value.input.rows, [])
  assert.equal(reopened.workspace.plans.value.length, 1)
  assert.equal(reopened.workspace.open('草稿备份'), true)
  assert.deepEqual(reopened.team.current.value.input.rows, rows, '刷新后仍可恢复新建前的草稿')
})

test('新建空白方案同时清除历史扁平与嵌套时间别名', () => {
  const { team, workspace } = boot(memory())
  delete team.current.value.input.axisTiming
  delete team.current.value.input.loopSegments
  Object.assign(team.current.value.input, {
    practicalDuration: 99,
    timing: { practicalDuration: 99, mode: 'countup', startup: { start: 2, end: 4 }, loopSegments: [{ start: 3, end: 5 }] },
    windowStart: 7,
    loopGap: 1.5,
  })
  assert.equal(normalizeAxisTiming(team.current.value.input).practicalDuration, 99)
  assert.equal(workspace.newBlank(), true)
  const blank = team.current.value.input
  for (const key of ['axisTiming', 'timing', 'practicalDuration', 'windowStart', 'loopGap']) assert.equal(key in blank, false, key)
  assert.equal(normalizeAxisTiming(blank).practicalDuration, 120)
  assert.equal(normalizeAxisTiming(blank).mode, 'countdown')
  assert.deepEqual(normalizeAxisTiming(blank).loopSegments, undefined)
})

test('新建空白方案不修改已保存方案、source 或方案列表', () => {
  const disk = memory()
  const { team, workspace, rotation } = boot(disk)
  const card = new URL('../../_scripts/baseline/rotations/守岸人@c3.json', import.meta.url)
  assert.equal(workspace.importFile(readFileSync(card, 'utf8'), '守岸人@c3.json'), true)
  workspace.saveAs('来源方案')
  rotation.appendSkill('shou', team.current.value.members[0].skills[0].id)
  team.applyAxisTiming({ practicalDuration: 80, loopStart: 5, loopEnd: 20 })
  const original = JSON.stringify(workspace.plans.value)
  const before = team.current.value
  assert.equal(workspace.newBlank(), true)
  assert.equal(JSON.stringify(workspace.plans.value), original)
  assert.equal(workspace.active.value, null)
  assert.equal(workspace.source.value, null)
  assert.deepEqual(team.current.value.input.rows, [])
  assert.deepEqual(team.current.value.input.team, before.input.team)
  assert.equal(workspace.open('来源方案'), true)
  assert.deepEqual(team.current.value, before)
})

test('方案文件菜单提供新建空白方案，失败走错误且不改变当前方案', async t => {
  const { team, workspace } = boot(memory())
  const server = await componentServer(t)
  const { default: Controls } = await server.ssrLoadModule('/src/plans/PlanControls.vue.test-client.js')
  const errors = []
  const find = mountComponent(t, Controls, { workspace, options: [], onError: message => errors.push(message) })
  assert.equal(find(node => node.tag === 'button' && node.text === '复制当前轴'), undefined)
  find(node => node.tag === 'button' && node.text === '新建空白方案').props.onClick()
  assert.deepEqual(errors, [])
  assert.equal(workspace.status.value, '已新建空白方案，原草稿已另存为自建方案')
  assert.equal(workspace.plans.value[0].name, '草稿备份')
  assert.deepEqual(team.current.value.input.rows, [])
  const failing = { ...workspace, newBlank: () => { throw new Error('磁盘错误') } }
  const beforeFailure = team.current.value
  const failedFind = mountComponent(t, Controls, { workspace: failing, options: [], onError: message => errors.push(message) })
  failedFind(node => node.tag === 'button' && node.text === '新建空白方案').props.onClick()
  assert.deepEqual(errors, ['磁盘错误'])
  assert.equal(team.current.value, beforeFailure)
})

test('载入方案合并为一个下拉，分组值带前缀且自建方案可与预设 id 同名', async t => {
  const { workspace } = boot(memory())
  workspace.saveAs('plan_zanfei')
  const server = await componentServer(t)
  const { default: Controls } = await server.ssrLoadModule('/src/plans/PlanControls.vue.test-client.js')
  const find = mountComponent(t, Controls, { workspace, options: [{ value: 'plan_zanfei', label: '赞菲预设' }], onError: () => {} })
  const selects = []
  const visit = node => {
    if (node?.tag === 'select') selects.push(node)
    for (const child of node?.children ?? []) visit(child)
  }
  visit(find(node => node.tag === 'section'))
  assert.equal(selects.length, 1)
  const groups = selects[0].children.filter(node => node.tag === 'optgroup')
  assert.deepEqual(groups.map(node => node.props.label), ['已核验轴', '待核验轴', '自建轴'])
  const controlsSource = readFileSync(new URL('../src/plans/PlanControls.vue', import.meta.url), 'utf8')
  assert.match(controlsSource, /:value="`preset:\$\{option\.value\}`"/)
  assert.match(controlsSource, /:value="`plan:\$\{plan\.name\}`"/)
  assert.match(controlsSource, /@media \(max-width: 720px\) \{ \.plan-file-menu \{ flex-basis: 100%; \} \}/, '窄屏文件菜单固定从左边缘展开，避免右对齐越界')
  const presetTarget = { value: 'preset:plan_zanfei' }
  selects[0].props.onChange({ currentTarget: presetTarget })
  assert.equal(workspace.active.value, null, '同名时预设选项必须载入预设而非自建方案')
  assert.equal(Math.round(workspace.plans.value.length), 1)
  const planTarget = { value: 'plan:plan_zanfei' }
  selects[0].props.onChange({ currentTarget: planTarget })
  assert.equal(workspace.active.value, 'plan_zanfei')
  assert.equal(find(node => node.tag === 'button' && node.text === '导出方案（JSON）') !== undefined, true)
})

test('方案文件命名框回显已保存名称，保存名称/另存为副本/新建空白都按预期生效', async t => {
  const { team, workspace } = boot(memory())
  const server = await componentServer(t)
  const { default: Controls } = await server.ssrLoadModule('/src/plans/PlanControls.vue.test-client.js')
  const errors = []
  const find = mountComponent(t, Controls, { workspace, options: [], onError: message => errors.push(message) })
  const nameInput = () => find(node => node.props?.['aria-label'] === '方案名称')
  const inputValue = () => nameInput().props.value ?? ''
  const setValue = async value => {
    nameInput().props.onInput({ target: { value } })
    await nextTick()
  }
  assert.equal(inputValue(), '')
  await setValue('新方案A')
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  await nextTick()
  assert.equal(workspace.active.value, '新方案A')
  assert.equal(inputValue(), '新方案A', '保存后命名框必须回显已保存名称')
  // 修改命名框后点保存名称：重命名当前方案而不是另存一份
  await setValue('新方案B')
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  await nextTick()
  assert.equal(workspace.active.value, '新方案B')
  assert.deepEqual(workspace.plans.value.map(plan => plan.name), ['新方案B'])
  assert.equal(inputValue(), '新方案B')
  // 另存为副本：保留原名并创建副本
  await setValue('新方案B副本')
  const copy = find(node => node.tag === 'button' && node.text === '另存为副本')
  assert.ok(copy && !copy.props.disabled)
  copy.props.onClick()
  await nextTick()
  assert.equal(workspace.active.value, '新方案B副本')
  assert.deepEqual(workspace.plans.value.map(plan => plan.name), ['新方案B', '新方案B副本'])
  assert.equal(inputValue(), '新方案B副本')
  // 新建空白后命名框清空，等待重新命名
  find(node => node.tag === 'button' && node.text === '新建空白方案').props.onClick()
  await nextTick()
  assert.equal(workspace.active.value, null)
  assert.equal(inputValue(), '')
  assert.deepEqual(errors, [])
})

test('旧草稿保存失败时拒绝新建空白方案，保留当前轴', () => {
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => ({ getItem: () => null, setItem: () => { throw new Error('配额已满') } }))
  const before = team.current.value
  assert.throws(() => workspace.newBlank(), /写入失败/)
  assert.equal(team.current.value, before)
  assert.equal(workspace.active.value, null)
  assert.equal(workspace.saveState.value, 'failed')
})

test('空白草稿第二次本地写入失败时拒绝切换，旧草稿备份仍可恢复', () => {
  const values = new Map()
  let writes = 0
  let failAt = 0
  const disk = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      writes++
      if (writes === failAt) throw new Error('第二次写入失败')
      values.set(key, value)
    },
  }
  const { team, workspace, rotation } = boot(disk)
  team.changeLoadout('jin', 'chain', 3)
  rotation.appendSkill('jin', 'a1')
  const before = team.current.value
  failAt = writes + 2
  assert.throws(() => workspace.newBlank(), /本地存储写入失败/)
  assert.equal(team.current.value, before)
  assert.equal(workspace.active.value, '草稿备份')
  assert.equal(workspace.plans.value.length, 1)
  assert.deepEqual(workspace.plans.value[0].input.rows, before.input.rows)
  assert.equal(workspace.saveState.value, 'failed')
  assert.equal(JSON.parse(values.get(storageKey)).active, '草稿备份')
})

test('已激活方案的空白草稿写入失败时拒绝切换并保留原方案', () => {
  const values = new Map()
  let writes = 0
  let failAt = 0
  const disk = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      writes++
      if (writes === failAt) throw new Error('第二次写入失败')
      values.set(key, value)
    },
  }
  const { team, workspace, rotation } = boot(disk)
  workspace.saveAs('原方案')
  team.changeLoadout('jin', 'chain', 2)
  rotation.appendSkill('jin', 'a1')
  const before = team.current.value
  const plansBefore = JSON.stringify(workspace.plans.value)
  failAt = writes + 2
  assert.throws(() => workspace.newBlank(), /本地存储写入失败/)
  assert.equal(team.current.value, before)
  assert.equal(workspace.active.value, '原方案')
  assert.equal(JSON.stringify(workspace.plans.value), plansBefore)
  assert.equal(workspace.saveState.value, 'failed')
  assert.equal(JSON.parse(values.get(storageKey)).active, '原方案')
})

test('空白草稿本地写入失败时不上传未采用的空白状态', async () => {
  const values = new Map()
  let writes = 0
  let failAt = 0
  let remoteSaves = 0
  const disk = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      writes++
      if (writes === failAt) throw new Error('第二次写入失败')
      values.set(key, value)
    },
  }
  const remote = {
    connection: 'online',
    load: async () => ({ data: null }),
    save: async () => { remoteSaves++ },
    pushNow: async () => true,
    stop() {},
    watch() {},
  }
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => disk, remote)
  await new Promise(resolve => setImmediate(resolve))
  remoteSaves = 0
  failAt = writes + 2
  assert.throws(() => workspace.newBlank(), /本地存储写入失败/)
  assert.equal(remoteSaves, 1, '只允许上传已成功落盘的旧草稿备份，不上传失败的空白草稿')
  assert.equal(workspace.active.value, '草稿备份')
})

test('坏存档保留原文，存储读取或写入失败后仍可导出', () => {
  const disk = memory()
  disk.setItem(storageKey, '{')
  const broken = boot(disk)
  // 默认工作区已换成已核验轴「01今折守-双喷轴」（plan_jin_60s_ref，112 行）：整轴复算 3,863,026。
  assert.equal(Math.round(broken.team.current.value.result.total), 3863026)
  assert.match(broken.workspace.status.value, /无法恢复/)
  broken.workspace.saveAs('备份方案')
  assert.equal(disk.getItem(storageKey), '{')
  assert.match(broken.workspace.exportFile(), /备份方案/)

  const team = createTeamStore()
  const blocked = createPlanStore(team, () => { throw new Error('存储不可用') })
  assert.match(blocked.status.value, /无法恢复/)
  const quota = boot({ getItem: () => null, setItem: () => { throw new Error('配额已满') } })
  quota.workspace.saveAs('配额已满')
  // 失败必须可见：文案从「保存失败」改成更具体的「写入失败」，判据仍是"界面上能看到失败原因"。
  assert.match(quota.workspace.status.value, /写入失败/)
  assert.equal(quota.workspace.saveState.value, 'failed')
  assert.match(quota.workspace.exportFile(), /配额已满/)
})
