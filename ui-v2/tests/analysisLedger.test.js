import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { analysisCurve, damageDistribution, selectAnalysisLedger, sliceAnalysisCurve } from '../src/analysis/analysisLedger.js'
import { analysisBuffGroups, analysisBuffLanes, filterAnalysisWindows, selectAnalysisBuffs } from '../src/analysis/analysisBuffs.js'
import { selectAnalysisRange, timelineDamageLane, timelineStepLanes } from '../src/analysis/analysisTimeline.js'

const members = [{ key: 'a', name: '甲', skills: [{ id: 'a1', name: '一段' }] }, { key: 'b', name: '乙' }]
const window = (id, fields) => ({ id, name: '同名增益', start: 0, end: 20, windowConfirmed: true, ...fields })

test('同刻零伤事件保留原步号，派生仅按来源账关联，长轴按实际结算时间累计', () => {
  const result = {
    rows: [{ t: 1, chr: 'a', event: 'fieldEnter', direct: 0, hitIndexes: [] }, { t: 1, chr: 'b', skill: 'a1', direct: 12, hitIndexes: [0] }],
    hits: [{ t: 1, chr: 'b', rowIdx: 1, dmg: 12, detail: { types: ['普攻', '重击', '普攻'], castTypes: ['共鸣技能'] } },
      { t: 1, chr: 'a', dmg: 3, auto: true }, { t: 1, chr: 'a', dmg: 5 }],
    autoSources: [[1, 1, 'auto']], effectDetails: [{ t: 2, dmg: 11 }, { t: 1000000, dmg: 13 }, { t: null, dmg: 9 }],
  }
  const ledger = selectAnalysisLedger({ input: { rows: [] }, result, members })
  assert.deepEqual(ledger.steps.map(step => [step.rowIndex, step.name]), [[0, '登场'], [1, '技能未记录']])
  const [firstLane, secondLane] = timelineStepLanes(ledger.steps, ledger.range)
  assert.deepEqual(firstLane.marks[0].items.map(step => step.rowIndex), [0, 1])
  assert.deepEqual(secondLane.marks[0].items.map(step => step.rowIndex), [0, 1])
  assert.deepEqual(ledger.steps[1].related.map(item => item.kind), ['hit', 'auto'])
  assert.equal(ledger.records.find(item => item.kind === 'derived').rowIndex, null)
  const curve = analysisCurve(ledger.records, 54)
  assert.deepEqual(curve, { points: [{ t: 1, cum: 20 }, { t: 2, cum: 31 }, { t: 1000000, cum: 44 }], untimed: 9, unexplained: 1 })
  assert.deepEqual(sliceAnalysisCurve(curve.points, { start: 2, end: 2 }), { baseline: 20, points: [{ t: 2, cum: 31 }] })
  const damage = timelineDamageLane(ledger.records, ledger.range, 'sec', 'all')
  assert.equal(damage.items.length, 3)
  assert.deepEqual(damage.items.map(item => item.damage), [20, 11, 13])
  const grouping = damageDistribution(ledger.records, 'type')
  assert.equal(grouping.items.find(item => item.label === '普攻／重击').damage, 12)
  assert.equal(grouping.total, 53)
  assert.equal(damageDistribution([{ kind: 'hit', type: '普攻', damage: 0 }], 'type').items[0].ratio, null)
  assert.equal(selectAnalysisRange('7', '6', ledger.range), null)
  assert.deepEqual(selectAnalysisRange('0', '', ledger.range), ledger.range)
})

test('已关窗实例保留，重叠区间按并集，只有逐击证据才认实际读取', () => {
  const hist = [
    window('first', { instanceId: 'first#1', start: 0, closedAt: 4, closeKnown: true, closeReason: 'refresh', triggerConfirmed: true, sourceRowIdx: 0 }),
    window('first', { instanceId: 'first#2', start: 3, closedAt: 6, closeKnown: true, closeReason: 'off', triggerConfirmed: false, sourceRowIdx: 0 }),
    window('first', { instanceId: 'first#3', start: 7, closeReason: 'end_of_axis' }),
    window('first', { instanceId: 'first#4', start: 8, closeReason: 'delete' }),
    window('different', { instanceId: 'different#1', start: 1, closeReason: 'end_of_axis' }),
  ]
  const result = { rows: [{ t: 0, chr: 'a', event: 'fieldEnter', hitIndexes: [] }], buffWindowHistory: hist,
    buffs: [hist[2], hist[4]], hits: [
      { t: 2, chr: 'a', dmg: 2, buffIds: ['first'] },
      { t: 3, chr: 'a', dmg: 3, buffTrace: [{ id: 'first', name: '同名增益', status: 'skill', contribution: { instanceId: 'first#1', zone: 'deep', value: .25 } }] },
      { t: 4, chr: 'a', dmg: 3, buffTrace: [{ id: 'first', name: '同名增益', status: 'character', matched: true }] },
      { t: 10, chr: 'a', dmg: 1, effectBuffIds: ['different'] },
    ] }
  const ledger = selectAnalysisLedger({ input: { rows: [] }, result, members })
  const projected = selectAnalysisBuffs(result, ledger, members)
  assert.equal(projected.windows.length, 5)
  assert.equal(projected.windows.find(item => item.window.instanceId === 'first#1').sourceRow.rowIndex, 0)
  assert.equal(projected.windows.find(item => item.window.instanceId === 'first#2').sourceRow, null)
  assert.equal(projected.hitEvidence.get('hit:0')[0].status, 'unknown')
  assert.equal(projected.hitEvidence.get('hit:2')[0].status, 'not-covered')
  assert.deepEqual(projected.windows.find(item => item.window.instanceId === 'first#1').reads.map(read => read.record.key), ['hit:1'])
  assert.equal(projected.readsByBuff.get('different')[0].instance, null)
  const groups = analysisBuffGroups(projected.windows, ledger.range)
  assert.equal(groups.length, 2, '同名的不同 Buff 不并账')
  const group = groups.find(item => item.key === 'first')
  assert.equal(group.duration, 9)
  assert.equal(group.ratio, .9)
  assert.equal(group.lowerBound, true)
  const focused = filterAnalysisWindows(projected.windows, { start: 5, end: 5 }, { state: 'closed' })
  assert.deepEqual(focused.map(item => item.window.instanceId), ['first#2'])
  assert.equal(analysisBuffGroups(focused, { start: 5, end: 5 })[0].ratio, null)
  assert.equal(analysisBuffLanes(focused, { start: 5, end: 5 }, 'buff')[0].tracks[0][0].left, 5)
  const fallback = selectAnalysisBuffs({ ...result, buffWindowHistory: undefined }, ledger, members)
  assert.ok(fallback.snapshotOnly && fallback.windows.every(item => !item.exact))
  assert.equal(analysisBuffGroups(fallback.windows, ledger.range)[0].ratio, null)
  assert.notEqual(fallback.windows.length, projected.windows.length, '反向臂：终态快照丢失已关窗实例')
})

for (const id of ['plan_jin', 'plan_zanfei']) test(`${id} 当前分析累计末点对齐引擎总伤`, () => {
  const input = getPresetInput(id), result = simulateAxis(input)
  const ledger = selectAnalysisLedger({ input, result, members: getTeamView(input) })
  const curve = analysisCurve(ledger.records, result.total)
  assert.equal(curve.points.at(-1).cum, result.total)
  assert.equal(curve.unexplained, 0)
  assert.deepEqual(ledger.records.filter(item => item.kind === 'effect').map(item => item.t), result.effectDetails.map(item => item.t).sort((a, b) => a - b))
})
