import assert from 'node:assert/strict'
import test from 'node:test'
import { getAxisInspection, getPresetInput, simulateAxis } from '../src/engine/bridge.js'
import { buildBuffRowTracking, buffCellTitle, describeBuffWindow } from '../src/rotation/buffRowTracking.js'

const row = rowIndex => ({ rowIndex, skill: '同一技能', t: rowIndex })
const window = (id, fields = {}) => {
  const value = { id, name: '同名', start: 0, end: 9, sourceRowIdx: 0, sourceSkillName: '开窗技能', triggerConfirmed: true, windowConfirmed: true, ...fields }
  value.rowHits ??= [{ rowIdx: value.sourceRowIdx, t: value.start }]
  return value
}
const hit = (t, buffTrace = [], fields = {}) => ({ t, buffTrace, ...fields })
const candidate = (id, fields = {}) => ({ id, name: '同名', status: 'inactive', state: 'auto', ...fields })
const settings = buffs => ({ settings: { buffs } })
const byId = (entries, id) => entries.find(entry => entry.id === id)

function fixture({ hits = [], history = [], inspections = [], sameRow = false }) {
  const rows = Array.from({ length: hits.length + 2 }, (_, i) => row(i))
  const result = { hits, buffWindowHistory: history, rows: rows.map((r, i) => ({
    hitIndexes: sameRow ? i === 1 ? hits.map((_, j) => j) : [] : i > 0 && i <= hits.length ? [i - 1] : [],
  })) }
  return buildBuffRowTracking(result, rows, inspections)
}

test('轴行 Buff：同名不同 ID 不串；实吃／未吃可同列，旧账本或未知快照不可算实吃', () => {
  const model = fixture({ sameRow: true, history: [window('a'), window('b', { sourceRowIdx: 2 })], hits: [
    hit(2, [{ id: 'a', status: 'skill' }, { id: 'b', status: 'character', matched: true }], { idx: 7, name: '第一段' }),
    hit(3, [{ id: 'a', status: 'red' }], { idx: 8, effectBuffIds: ['b'] }),
    hit(4, null, { idx: 9, buffIds: ['a', 'c'], detail: { appliedBuffIds: ['a', 'd'] } }),
  ] })
  const entries = model.forRow(1)
  const a = byId(entries, 'a'), b = byId(entries, 'b')
  assert.deepEqual(a.states, ['used', 'unused', 'unknown'])
  assert.deepEqual(b.states, ['used', 'unused'])
  assert.equal(a.sourceRowIdx, 0)
  assert.equal(b.sourceRowIdx, 2)
  assert.deepEqual(byId(entries, 'c').states, ['unknown'])
  assert.deepEqual(byId(entries, 'd').states, ['unknown'])
  assert.match(buffCellTitle(a), /命中 7 第一段 · 2 秒：实际吃到（直伤）/)
  assert.match(buffCellTitle(b), /命中 8 .*实际吃到（效应）/)
})

test('灰色要求本行触发候选（或明确关闭）、完整命中观测和无覆盖窗；普通候选不铺灰', () => {
  const options = { selfSkill: [candidate('a')], selfOther: [candidate('b'), candidate('off', { state: 'off' })] }
  const snapshots = [null, settings(options)]
  const entries = history => fixture({ hits: [hit(2)], history, inspections: snapshots }).forRow(1)
  assert.deepEqual(entries([]).map(e => [e.id, e.states]), [['a', ['inactive']], ['off', ['inactive']]])
  assert.deepEqual(byId(entries([window('a')]), 'a').states, ['unused'])
  assert.deepEqual(byId(entries([window('a', { end: 1, closedAt: 1, closeKnown: true })]), 'a').states, ['inactive'])
  for (const history of [null, [window('a', { start: 2 })], [window('a', { end: null })],
    [window('a', { closeReason: 'delete', closedAt: 9, closeKnown: false })]]) {
    assert.deepEqual(byId(entries(history), 'a').states, ['unknown'])
  }
  const noTrace = fixture({ hits: [hit(2, null)], inspections: snapshots })
  assert.deepEqual(byId(noTrace.forRow(1), 'a').states, ['unknown'])
  assert.deepEqual(fixture({ history: [window('unrelated')], hits: [hit(2)] }).forRow(1), [])
  const openedAfterHit = entries([window('a', { start: 3, sourceRowIdx: 1, rowHits: [{ rowIdx: 1, t: 3 }] })])
  assert.deepEqual(byId(openedAfterHit, 'a').states, ['trigger', 'unknown'], '本行确实开窗，不能同时判本行候选未触发')
})

test('本拍开窗与续窗只落记录步；同秒覆盖不猜实例，已应用也可不知来源', () => {
  const a = window('a', { closedAt: 2, closeKnown: true, closeReason: 'refresh', rowHits: [{ rowIdx: 0, t: 0 }, { rowIdx: 3, t: 1.25 }] })
  const b = window('a', { start: 2, sourceRowIdx: 2, sourceSkillName: '刷新者', closeReason: 'end_of_axis' })
  const m = fixture({ history: [a, b], hits: [hit(2, [{ id: 'a', status: 'skill' }]), hit(3, [{ id: 'a', status: 'skill' }]), hit(1.25)] })
  assert.equal(byId(m.forRow(0), 'a').triggers.length, 1, '首次 rowHits 不重复画')
  assert.deepEqual(byId(m.forRow(1), 'a').states, ['used'])
  assert.equal(byId(m.forRow(1), 'a').sourceRowIdx, null, '不能选同秒的上一或下一窗口')
  assert.match(buffCellTitle(byId(m.forRow(1), 'a')), /本击窗口归属未记录/)
  assert.deepEqual(byId(m.forRow(2), 'a').states, ['trigger', 'used'])
  assert.match(buffCellTitle(byId(m.forRow(3), 'a')), /续窗：第 4 步 · 1.25 秒/)
  assert.match(describeBuffWindow(a), /触发方式：未记录；来源：开窗技能/)
  assert.match(describeBuffWindow(a), /开始：第 1 步 · 0 秒；结束：2 秒（覆盖刷新）/)
  assert.match(describeBuffWindow(b), /轴末仍开，实际结束未记录/)
  assert.match(describeBuffWindow({ ...a, triggerMode: 'active' }), /触发方式：主动/)
  assert.match(describeBuffWindow({ ...a, triggerMode: 'passive' }), /触发方式：被动/)
})

test('派生／未归属命中隔离：读实际记录，不补到时间最近的技能，也不把近邻补成触发步', () => {
  const hits = [hit(1, [{ id: 'a', status: 'skill' }])]
  const m = fixture({ history: [window('a', { sourceRowIdx: null, rowHits: [{ rowIdx: null, t: 1 }] })] })
  assert.deepEqual(m.forRow(1), [])
  assert.deepEqual(m.forHits(hits[0])[0].states, ['used'])
  assert.deepEqual(m.forHits({ hits })[0].states, ['used'])
  assert.equal(m.forHits(hits[0])[0].sourceRowIdx, null)
})

test('没有触发证据的写入只提供窗口上下文，写入行不显示触发或跳转', () => {
  const m = fixture({ history: [window('a', { triggerConfirmed: false, rowHits: [] })], hits: [hit(2, [{ id: 'a', status: 'skill' }])] })
  assert.deepEqual(m.forRow(0), [])
  const used = byId(m.forRow(1), 'a')
  assert.deepEqual(used.states, ['used'])
  assert.equal(used.sourceRowIdx, null)
  assert.match(buffCellTitle(used), /触发方式：未记录；来源：来源未记录/)
})

test('真实预设账本与正式候选：开窗、命中与 Buff 同 ID，渲染投影不改写结果', () => {
  const input = getPresetInput('plan_zanfei')
  const result = simulateAxis(input)
  const before = JSON.stringify(result)
  const inspections = getAxisInspection(input, result)
  assert.ok(inspections.some(item => Object.values(item.settings?.buffs ?? {}).flat().some(buff => buff.id === 'zan_set5_crit')))
  const m = buildBuffRowTracking(result, result.rows, inspections)
  const opened = result.buffWindowHistory.find(w => w.id === 'zan_set5_crit' && Number.isInteger(w.sourceRowIdx))
  assert.equal(opened.triggerConfirmed, false, '未标注的余烬规则窗口保留原始上下文')
  assert.ok(!byId(m.forRow(opened.sourceRowIdx), opened.id)?.states.includes('trigger'))
  const used = result.hits.find(h => Number.isInteger(h.rowIdx) && h.buffTrace?.some(b => b.id === opened.id && b.status === 'skill'))
  assert.ok(byId(m.forRow(used.rowIdx), opened.id).states.includes('used'))
  assert.equal(JSON.stringify(result), before)
  for (const [id, mode, timing] of [['zan_deep', 'active', '主动'], ['cjyd_p5a', 'passive', '被动']]) {
    const w = result.buffWindowHistory.find(item => item.id === id && item.triggerMode === mode)
    assert.ok(w?.triggerConfirmed, id)
    assert.match(buffCellTitle(byId(m.forRow(w.sourceRowIdx), id)), new RegExp(`触发方式：${timing}`))
  }
})

test('穗穗延奏安排三次翾舞，窗内重复读数只显示受益，R11 保留第三窗来源', () => {
  const axisRow = (t, chr, skill) => ({ t, chr, skill, mult: null, times: 1, res: 0 })
  const input = {
    version: 1, team: { main: '绯雪', sub1: '穗穗', sub2: null },
    axisInputs: { ssXwFfx: 600, ssXwIv: 6 },
    rows: [axisRow(0, '穗穗', 'r1'), axisRow(1, '穗穗', '延1'),
      ...[2, 8, 9, 14, 15, 20, 21, 26].map(t => axisRow(t, '绯雪', t === 20 ? 'r11' : 'a01'))],
  }
  // 为穗穗提供超过 200% 的面板 ER，使逐击账本有实际增伤读取证据。
  const result = simulateAxis({ ...input, loadout: { 穗穗: { er: 160 } } })
  const id = 'ss_shanhe_er_dmg'
  const windows = result.buffWindowHistory.filter(w => w.id === id)
  assert.deepEqual(windows.map(w => [w.start, w.end, w.closedAt]), [[7, 13, 13], [13, 19, 19], [19, 25, 25]])
  for (const w of windows) {
    assert.equal(w.triggerMode, 'passive')
    assert.equal(w.sourceSkillId, 'xw1')
    assert.equal(w.sourceRowIdx, 1)
    assert.equal(w.sourceAction.skillId, '延1')
    assert.equal(w.sourceAction.at, 1)
    assert.deepEqual(w.rowHits.map(h => [h.rowIdx, h.t]), [[1, w.start]])
  }
  const model = buildBuffRowTracking(result, result.rows)
  const scheduler = byId(model.forRow(1), id)
  assert.ok(scheduler.states.includes('delayed'))
  assert.ok(!scheduler.states.includes('trigger'))
  for (const index of [3, 4, 5, 6, 7, 8]) {
    const cell = byId(model.forRow(index), id)
    assert.deepEqual(cell.states, ['used'])
    assert.equal(cell.sourceRowIdx, 1)
  }
  const r11 = byId(model.forRow(7), id)
  assert.equal(r11.hits[0].window, windows[2])
  assert.match(buffCellTitle(r11), /触发方式：被动；来源：穗穗 · 翾舞\n来源动作：第 2 步 · 渌水盈盈 · 1 秒\n窗口开始：19 秒/)
  const expired = byId(model.forRow(9), id)
  assert.deepEqual(expired.states, ['unused'])
  assert.equal(expired.hits[0].reason, '窗口已到期')
  assert.match(buffCellTitle(expired), /窗口已到期/)

  const belowGate = simulateAxis({ ...input, axisInputs: { ...input.axisInputs, ssXwFfx: 200 } })
  assert.ok(belowGate.hits.some(h => h.sid === 'xw1'), '仍会执行一次翾舞')
  assert.ok(!belowGate.buffWindowHistory.some(w => w.id === id), '有翾舞不等于增伤门通过')
  assert.equal(byId(buildBuffRowTracking(belowGate, belowGate.rows).forRow(1), id), undefined)
})
