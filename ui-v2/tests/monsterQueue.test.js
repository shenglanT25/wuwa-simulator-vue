import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import { boot } from '../../_scripts/回归探针.mjs'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { simulateAxis } from '../src/engine/bridge.js'
import { duplicateEntries, entryPatch, gateDraft, queueDraft, queuePatch, selectEntry } from '../src/calculation/monsterQueue.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const cardUrl = name => new URL(`../../_scripts/baseline/rotations/${encodeURIComponent(name)}`, import.meta.url)
const memory = () => {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}
const queueSettings = (monsters, monMode = 0) => ({ monsters, monMode, target: null, replaceTarget: true })

test('多怪队列装填逐击对拍原版，摘掉队列逐位回到单目标基线', async t => {
  const team = createTeamStore()
  const baseline = team.current.value
  assert.equal(baseline.result.monQueue, undefined, '单目标结果不携带队列视图')
  const monsters = [{ name: 'A', hp: 5000 }, { name: 'B', hp: 1000000000 }]
  assert.ok(team.applyCalculationSettings(queueSettings(monsters)), team.error.value)
  const { input, result } = team.current.value
  assert.deepEqual(input.monsters, monsters)
  assert.equal(input.monMode, 0)
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  const expected = JSON.parse(legacy.run(`applyPlan(${JSON.stringify(input.presetId)});
    Mon.setQueue(${JSON.stringify(monsters)}); Mon.setMode(0); Mon.resetRun();
    JSON.stringify(runSimulation(currentAxis()))`))
  assert.equal(result.total, expected.cum + (expected.effTotal || 0))
  assert.deepEqual(result.hits.map(hit => hit.dmg), expected.hits.map(hit => hit.dmg))
  assert.deepEqual(result.monQueue.queue.map(q => [q.hpMax, q.dead]), expected.mon.queue.map(q => [q.hpMax, q.dead]))
  assert.equal(result.monQueue.idx, expected.mon.idx)
  assert.deepEqual(result.monQueue.kills.map(k => [k.t, k.src, k.name]), expected.mon.kills.map(k => [k.t, k.src, k.name]))
  assert.ok(result.monQueue.kills.length >= 1, 'A 有限血必须产生击败')
  t.diagnostic(`队列 ${monsters.length} 只，击败 ${result.monQueue.kills.length}，转火 ${result.monQueue.switches.length}，总伤 ${result.total}`)
  // 反向：摘掉队列必须逐位回到单目标基线（证明数字差异只来自队列支路）。
  assert.ok(team.applyCalculationSettings({ monsters: null, replaceTarget: true }), team.error.value)
  assert.equal(team.current.value.input.monsters, undefined)
  assert.deepEqual(team.current.value.result, baseline.result)
  // 非法输入 fail-closed。
  assert.throws(() => simulateAxis({ ...input, monsters: [1] }), /monsters 必须为对象数组/)
  assert.throws(() => simulateAxis({ ...input, monMode: 2 }), /monMode 须为 0 或 1/)
})

test('两态溢出按原版口径对拍：状态1 转余量、状态2 转全额，差值可逐笔解释', async t => {
  const team = createTeamStore()
  const monsters = [{ name: 'A', hp: 1 }, { name: 'B', hp: 1000000000 }]
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  const presetId = team.current.value.input.presetId
  const views = {}
  for (const mode of [0, 1]) {
    assert.ok(team.applyCalculationSettings(queueSettings(monsters, mode)), team.error.value)
    const result = team.current.value.result
    const expected = JSON.parse(legacy.run(`applyPlan(${JSON.stringify(presetId)});
      Mon.setQueue(${JSON.stringify(monsters)}); Mon.setMode(${mode}); Mon.resetRun();
      JSON.stringify(runSimulation(currentAxis()))`))
    assert.equal(result.total, expected.cum + (expected.effTotal || 0), `模式${mode} 总伤`)
    assert.deepEqual(result.monQueue.book, expected.mon.book, `模式${mode} 两本账`)
    assert.deepEqual(result.monQueue.overs.map(o => [o.t, o.dmg, o.mode]), expected.mon.overs.map(o => [o.t, o.dmg, o.mode]), `模式${mode} 溢出明细`)
    views[mode] = result.monQueue
  }
  assert.ok(views[0].overs.length >= 1)
  // 状态2 的 B 实扣 = 临死一击全额 > 状态1 的余量；差值 = Σ(全额 − 余量)。
  assert.ok(views[1].book.hit > views[0].book.hit, '状态2 扣血合计必须更多')
  const firstOver = views[0].overs[0]
  const kill = views[0].kills.find(k => k.t === firstOver.t)
  assert.equal(views[1].overs.find(o => o.t === firstOver.t).dmg, kill.dmg, '状态2 转移临死一击全额')
  assert.equal(firstOver.dmg, kill.over, '状态1 只转余量')
  t.diagnostic(`扣血合计 状态1 ${views[0].book.hit} / 状态2 ${views[1].book.hit}，溢出 ${views[0].overs.length} 笔`)
})

test('multiKill 轴卡导入保留队列，终态等于人工核验卡面；摘队列数字必变', () => {
  const raw = readFileSync(cardUrl('秧秧·玄翎.multiKill@c0.json'), 'utf8')
  const card = JSON.parse(raw)
  const team = createTeamStore()
  assert.ok(team.importCard(raw), team.error.value)
  const { input, result } = team.current.value
  assert.deepEqual(input.monsters, card.monsters)
  assert.equal(input.monMode, 0)
  assert.equal(Math.round(result.direct), card.expect.cum)
  const view = result.monQueue
  assert.equal(view.idx, card.expect.mon.idx)
  assert.deepEqual(view.kills.map(k => [k.t, k.src, k.name]), card.expect.mon.kills)
  assert.deepEqual(view.switches.map(s => [s.from, s.to, s.t]), card.expect.mon.switches)
  assert.deepEqual(view.clears.map(c => [c.t, c.stacks]), card.expect.mon.clears)
  assert.deepEqual(view.queue.map(q => [q.hpMax, q.dead]), card.expect.mon.queue)
  const withQueue = result.total
  assert.ok(team.applyCalculationSettings({ monsters: null, replaceTarget: true }), team.error.value)
  assert.equal(team.current.value.result.monQueue, undefined)
  assert.notEqual(team.current.value.result.total, withQueue, '摘掉队列后击杀/转火消失，数字必须变')
})

test('switchTarget／lockOn 事件与队列联动：真切、锁定不动、未知 fail-closed', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const monsters = [{ name: 'A', hp: 1000000000 }, { name: 'B', hp: 1000000000 }]
  assert.ok(team.applyCalculationSettings(queueSettings(monsters)), team.error.value)
  const main = team.current.value.members[0].key
  const mid = team.current.value.input.rows[2].t
  const switchKey = rotation.appendEvent({ t: mid, chr: main, event: 'switchTarget', target: 'B' })
  assert.notEqual(switchKey, null, team.error.value)
  let view = team.current.value.result.monQueue
  assert.equal(view.idx, 1, 'switchTarget 切到 B')
  assert.ok(view.switches.some(s => s.via === 'event' && s.to === 1))
  assert.equal(view.misses.length, 0)
  assert.equal(rotation.rows.value.find(row => row.key === switchKey).direct, 0, '事件行零伤')
  // lockOn 只派发规则，不切当前目标。
  const lockKey = rotation.appendEvent({ t: mid + 0.1, chr: main, event: 'lockOn', target: 'A' })
  assert.notEqual(lockKey, null, team.error.value)
  view = team.current.value.result.monQueue
  assert.equal(view.idx, 1, 'lockOn 不改变当前目标')
  // 未知目标 fail-closed：不切、记 switchMiss。
  const unknownKey = rotation.appendEvent({ t: mid + 0.2, chr: main, event: 'switchTarget', target: 'C' })
  assert.notEqual(unknownKey, null, team.error.value)
  view = team.current.value.result.monQueue
  assert.equal(view.idx, 1)
  assert.ok(view.misses.some(m => m.reason === 'unknown' && m.want === 'C'))
  // 反向：删掉切换事件，当前目标回到队列首只。
  assert.equal(rotation.edit('delete', unknownKey), true)
  assert.equal(rotation.edit('delete', lockKey), true)
  assert.equal(rotation.edit('delete', switchKey), true)
  assert.equal(team.current.value.result.monQueue.idx, 0)
  // 单怪默认态：switchTarget 记 single，不新建假目标。
  assert.ok(team.applyCalculationSettings({ monsters: null, replaceTarget: true }), team.error.value)
  const singleKey = rotation.appendEvent({ t: mid, chr: main, event: 'switchTarget', target: 'B' })
  assert.notEqual(singleKey, null, team.error.value)
  assert.equal(team.current.value.result.monQueue, undefined)
})

test('队列随方案保存、刷新恢复与导出导入完整保留，Cost/阶级登记不冒充计算口径', async t => {
  const team = createTeamStore()
  const monsters = [{ name: 'A', hp: 5000, cost: 1, tier: '轻波级' }, { name: 'B', hp: 1000000000 }]
  assert.ok(team.applyCalculationSettings({
    ...queueSettings(monsters, 1), axisInputs: { harmCost: 4, targetTier: 1 },
  }), team.error.value)
  const snapshot = team.current.value
  assert.equal(snapshot.input.monsters[0].cost, 1, '登记字段随队列保存')
  assert.equal(snapshot.input.monsters[0].tier, '轻波级')
  assert.equal(snapshot.result.calculationSettings.axisInputs.harmCost, 4, '计算口径仍是轴级输入')
  const disk = memory()
  const workspace = createPlanStore(team, () => disk)
  workspace.saveAs('多怪方案')
  const restored = createTeamStore()
  createPlanStore(restored, () => disk)
  assert.deepEqual(restored.current.value, snapshot, '刷新恢复逐位一致')
  const exported = workspace.exportFile()
  assert.match(exported, /"monsters"/)
  assert.match(exported, /"monMode": 1/)
  const imported = createTeamStore()
  const importedWorkspace = createPlanStore(imported, () => memory())
  assert.equal(importedWorkspace.importFile(exported, '多怪方案.json'), true, imported.error.value)
  assert.deepEqual(imported.current.value, snapshot)
  // 登记 Cost 不参与计算：只改登记字段不动口径 ⇒ 数字一位不动；改轴级口径 ⇒ 数字必须变。
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  const presetId = snapshot.input.presetId
  const gateOnly = JSON.parse(legacy.run(`applyPlan(${JSON.stringify(presetId)});
    Mon.setQueue(${JSON.stringify(monsters.map(({ cost, tier, ...rest }) => rest))}); Mon.setMode(1); Mon.resetRun();
    AxisIn.set('harmCost', 4); AxisIn.set('targetTier', 1);
    JSON.stringify(runSimulation(currentAxis()))`))
  assert.equal(snapshot.result.total, gateOnly.cum + (gateOnly.effTotal || 0), '登记 Cost/阶级不进计算')
  // 阶级门真读轴级输入：露帕【追猎】轴 targetTier 1→0 数字必须变（plan_jin 不读这两个口径，不能拿它当判据）。
  const lupa = createTeamStore()
  assert.ok(lupa.importCard(readFileSync(cardUrl('露帕.json'), 'utf8')), lupa.error.value)
  assert.ok(lupa.applyCalculationSettings({
    ...queueSettings([{ name: 'A', hp: null }, { name: 'B', hp: null }]), axisInputs: { targetTier: 1 },
  }), lupa.error.value)
  const tierOn = lupa.current.value.result.total
  assert.ok(lupa.applyCalculationSettings({ axisInputs: { targetTier: 0 } }), lupa.error.value)
  assert.notEqual(lupa.current.value.result.total, tierOn, '轴级阶级口径变化必须影响计算')
  t.diagnostic(`登记 cost 1 不改数字；露帕轴 targetTier 1→0 总伤 ${tierOn} → ${lupa.current.value.result.total}`)
})

test('队列草稿逻辑：自建必填名称、空队列拒绝、同名提示、设为首目标', () => {
  const team = createTeamStore()
  const { catalog } = team
  const custom = selectEntry('custom', catalog)
  assert.throws(() => entryPatch(custom), /自建目标需要名称/)
  assert.throws(() => queuePatch([], gateDraft({}, {})), /至少需要一只目标/)
  const named = { ...custom, name: '试算甲', hp: '5000' }
  const patch = queuePatch([named, selectEntry('', catalog)], { cost: 3, tier: 0, mode: 1 })
  assert.deepEqual(patch.monsters[0], { hp: 5000, monId: null, name: '试算甲', cost: 4 })
  assert.equal(patch.monMode, 1)
  assert.deepEqual(patch.axisInputs, { harmCost: 3, targetTier: 0 })
  assert.equal(patch.target, null)
  assert.deepEqual(queueDraft({ monsters: patch.monsters }).map(entry => entry.source), ['custom', ''])
  assert.deepEqual(duplicateEntries([named, { ...named }], catalog), [1])
  assert.deepEqual(duplicateEntries([named, selectEntry('', catalog)], catalog), [])
  const listed = selectEntry(catalog.monsters[0].monId, catalog)
  assert.equal(listed.name, catalog.monsters[0].name)
  assert.equal(listed.hp, '', '选怪不自动采用资料血量')
})

test('同一 tick 连改字段再添加目标不丢草稿（增量在 ref 层合并）', async t => {
  const server = await componentServer(t)
  const { default: Settings } = await server.ssrLoadModule('/src/calculation/CalculationSettings.vue.test-client.js')
  const team = createTeamStore()
  const applies = []
  const find = mountComponent(t, Settings, {
    snapshot: team.current.value, catalog: team.catalog, expanded: true, onApply: s => applies.push(s),
  })
  const textOf = node => node.text + node.children.map(textOf).join('')
  const entries = () => {
    const out = []
    const walk = node => { if (node.tag === 'fieldset' && node.props.class === 'queue-entry') out.push(node); node.children.forEach(walk) }
    walk(find(node => node.tag === 'details'))
    return out
  }
  const field = (entry, pred) => entry.children.filter(n => n.tag === 'label').flatMap(l => l.children).find(pred)
  await nextTick()
  find(node => node.tag === 'select' && node.props['aria-label'] === '目标模式').props['onUpdate:modelValue']('queue')
  await nextTick()
  // 同一 tick：改来源 → 填名字 → 填血量 → 点添加（旧 props 竞态会把名字吞掉）。
  field(entries()[0], n => n.tag === 'select').props.onChange({ target: { value: 'custom' } })
  await nextTick()
  field(entries()[0], n => n.tag === 'input' && n.props.type === 'text').props.onInput({ target: { value: 'A' } })
  field(entries()[0], n => n.tag === 'input' && n.props.placeholder === '不限制').props.onInput({ target: { value: '5000' } })
  find(node => node.tag === 'button' && textOf(node) === '添加目标').props.onClick()
  await nextTick()
  assert.equal(entries().length, 2)
  field(entries()[1], n => n.tag === 'select').props.onChange({ target: { value: 'custom' } })
  await nextTick()
  field(entries()[1], n => n.tag === 'input' && n.props.type === 'text').props.onInput({ target: { value: 'B' } })
  field(entries()[1], n => n.tag === 'input' && n.props.placeholder === '不限制').props.onInput({ target: { value: '1000000000' } })
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'FormData')
  Object.defineProperty(globalThis, 'FormData', { configurable: true, value: class { get() { return null } } })
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'FormData', previous); else delete globalThis.FormData })
  const form = find(node => node.tag === 'form')
  form.props.onSubmit({ currentTarget: form, preventDefault() {} })
  await nextTick()
  assert.equal(applies.length, 1, '提交必须成功（名字没有丢）')
  assert.deepEqual(applies[0].monsters, [
    { hp: 5000, monId: null, name: 'A', cost: 4 },
    { hp: 1000000000, monId: null, name: 'B', cost: 4 },
  ])
})

test('队列表单与事件编辑器目标候选的实际渲染', async t => {
  const server = await componentServer(t)
  const { default: Settings } = await server.ssrLoadModule('/src/calculation/CalculationSettings.vue.test-client.js')
  const team = createTeamStore()
  assert.ok(team.applyCalculationSettings(queueSettings([{ name: 'A', hp: null }, { name: 'B', hp: null }])), team.error.value)
  const switches = []
  const find = mountComponent(t, Settings, {
    snapshot: team.current.value, catalog: team.catalog, expanded: true,
    onSwitch: target => switches.push(target),
  })
  await nextTick()
  const mode = find(node => node.tag === 'select' && node.props['aria-label'] === '目标模式')
  assert.deepEqual(mode.children.filter(node => node.tag === 'option').map(option => option.props.value), ['single', 'queue'])
  // 队列分支已渲染（快照带 monsters ⇒ 初始 mode=queue）：自建名称回读可见。
  assert.ok(find(node => node.tag === 'input' && node.props.value === 'A'), '只有名字的队列项回读为自建且保住名字')
  const overflow = find(node => node.tag === 'select' && node.props['aria-label'] === '溢出模式')
  assert.deepEqual(overflow.children.filter(node => node.tag === 'option').map(option => option.props.value), [0, 1], '溢出模式两态可选')
  assert.ok(find(node => node.tag === 'select' && node.props['aria-label'] === 'Cost 计算口径'))
  assert.ok(find(node => node.tag === 'select' && node.props['aria-label'] === '阶级计算口径'))
  const textOf = node => node.text + node.children.map(textOf).join('')
  const fire = find(node => node.tag === 'button' && textOf(node) === '转火到此' && !node.props.disabled)
  assert.ok(fire, '存活且非当前目标可转火')
  fire.props.onClick()
  assert.deepEqual(switches, ['B'])
  // 事件编辑器：目标候选来自队列（datalist），switchTarget 仍必填。
  const { default: AxisEventDialog } = await server.ssrLoadModule('/src/rotation/AxisEventDialog.vue.test-client.js')
  const dialog = shallowRef(null)
  const Host = defineComponent({ setup: () => () => h(AxisEventDialog, {
    ref: dialog, members: team.current.value.members, apply: () => '', targetOptions: ['A', 'B'],
  }) })
  const findDialog = mountComponent(t, Host, {})
  dialog.value.open({ t: 1, chr: team.current.value.members[0].key, event: 'switchTarget' })
  await nextTick()
  const target = findDialog(node => node.props['aria-label'] === '事件目标')
  assert.equal(target.props.list, 'axis-event-targets')
  assert.equal(target.props.required, true)
  const datalist = findDialog(node => node.tag === 'datalist')
  assert.deepEqual(datalist.children.filter(node => node.tag === 'option').map(option => option.props.value), ['A', 'B'])
})