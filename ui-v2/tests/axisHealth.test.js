import assert from 'node:assert/strict'
import test from 'node:test'
import { getAxisInspection, getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { selectAxisHealth } from '../src/rotation/axisHealth.js'
import { countAggregateCells, highlightIssue, measureAxis } from '../src/rotation/axisHealthDom.js'

const codes = issues => issues.map(issue => issue.code)
const inspect = (row, settings, result) => selectAxisHealth({ rows: [{ row, settings }], result })

test('体检与逐行检查器生产判据一致，事件跳过，显式零、死前置、失效资源徽章与正常 flag 分开', () => {
  const input = { version: 1, team: { main: '绯雪', sub1: '穗穗', sub2: '守岸人' }, rows: [
    { t: 0, chr: '穗穗', event: 'fieldEnter' },
    { t: 1, chr: '绯雪', skill: 'a02', xl: 0, times: 1 },
    { t: 2, chr: '穗穗', skill: '延1', pre: 600, flag: true, resourceOverrides: { old: 1 } },
  ] }
  const result = simulateAxis(input), before = JSON.stringify({ input, result })
  const rows = getAxisInspection(input, result)
  for (const i of [1, 2]) assert.deepEqual(JSON.parse(JSON.stringify(rows[i].settings)), getRowSettings(input, i, result))
  const issues = selectAxisHealth({ rows, result })
  assert.ok(issues.some(i => i.rowIndex === 1 && i.code === 'missing-badge' && i.evidence.includes('xl=0')))
  assert.ok(issues.some(i => i.rowIndex === 2 && i.code === 'dead-field' && i.key === 'pre'))
  assert.ok(issues.some(i => i.rowIndex === 2 && i.code === 'stuck-badge' && i.evidence.includes('old')))
  assert.ok(!issues.some(i => i.key === 'flag'))
  assert.equal(JSON.stringify({ input, result }), before)
  assert.deepEqual(inspect({ flag: true, resourceOverrides: { spend: 0 } }, { trackedResource: {} }), [])
})

test('候选无窗口不等于未享受，有真实 red 追踪、效应、已应用或 inactive 均不重复报', () => {
  const check = (hit, buff = {}, windows = [], row = {}) => inspect(row,
    { buffs: { teamSkill: [{ id: 'b', status: 'red', ...buff }] } },
    { rows: [{ hitIndexes: [0] }], hits: [{ t: 2, buffTrace: [], ...hit }], buffWindowHistory: windows })
  const [untriggered] = check({}, {}, [{ id: 'b', start: 3, end: 4 }])
  assert.equal(untriggered?.code, 'buff-candidate', '候选红标缺少命中窗口，应报告受益判定缺证据')
  assert.match(untriggered.title, /未见触发窗口/)
  assert.match(check({}, {}, [{ id: 'b', start: 1, end: 4 }])[0].title, /待确认/)
  assert.match(check({ buffTrace: null })[0].title, /待确认/)
  assert.match(check({}, {}, [], { buffStates: { b: 'off' } })[0].title, /强制关闭/)
  for (const hit of [{ buffTrace: [{ id: 'b', status: 'red' }] }, { effectBuffIds: ['b'] }, { detail: { appliedBuffIds: ['b'] } }]) {
    assert.deepEqual(check(hit), [])
  }
  for (const status of ['inactive', 'unknown', 'character', 'skill']) assert.deepEqual(check({}, { status }), [])
})

test('重复聚合只认桌面同文占位且无段账，不把多段技能、不同段号或单个占位报错', () => {
  const count = texts => countAggregateCells({ querySelectorAll(selector) {
    assert.equal(selector, '.seg-damage-table tbody .seg-aggregate')
    return texts.map(textContent => ({ textContent }))
  } })
  const check = (texts, hit) => codes(selectAxisHealth({ rows: [{ row: {}, aggregateCount: count(texts) }],
    result: { rows: [{ hitIndexes: [0] }], hits: [hit] } }))
  const duplicate = ['当前聚合结算', '当前聚合结算']
  assert.deepEqual(check(duplicate, {}), ['aggregate'])
  assert.deepEqual(check(duplicate, { segmentIndex: 0 }), [])
  assert.deepEqual(check(['当前聚合结算'], {}), [])
  assert.deepEqual(check(['段1 —', '段2 —'], {}), [])
})

test('时序按来源行归属，待处置异常、逆序与合法跨拍提示分级，已解决或无来源不乱挂行', () => {
  const rows = [{ row: {} }, { row: {} }]
  const result = { duration: 10, resourceAnomalies: { items: [
    { rowIndex: 1, blocking: true, label: '雪锈' }, { rowIndex: 0, blocking: true, resolved: true },
  ] }, resourceStateLedger: [{ rowIndex: 0, t: 1, lastT: 3 }, { rowIndex: 1, t: 5, lastT: 4 }],
  buffWindowHistory: [{ sourceRowIdx: 0, start: 1, end: 10000, id: 'kept' }, { sourceRowIdx: 1, start: 2, closedAt: 1, id: 'bad' },
    { sourceRowIdx: null, start: 0, end: 10000, id: 'unknown' }] }
  const issues = selectAxisHealth({ rows, result })
  assert.deepEqual(codes(issues), ['resource-anomaly', 'resource-time', 'buff-time', 'resource-span', 'buff-tail'])
  assert.deepEqual(issues.map(i => [i.priority, i.rowIndex]), [['P1', 1], ['P1', 1], ['P1', 1], ['P3', 0], ['P3', 0]])
  assert.equal(issues.at(-1).key, 'kept')
})

test('布局由实测尺寸判，三倍边界、隐藏控件、原生校验和草稿状态', () => {
  const box = (width, nodes = {}) => ({ getBoundingClientRect: () => ({ width, right: width }), querySelector: selector => nodes[selector] })
  const table = box(672283, { 'thead th:last-child': box(672283) })
  const viewport = box(1020, { '.rotation-table': table, '.rotation-table th.axis-buff-col': box(5616) })
  const drawer = box(510, { '.seg-damage-table-wrap': box(480, { '.seg-damage-table': box(650) }), '[data-resource-dirty]': {} })
  const invalid = { willValidate: true, validity: { valid: false }, getAttribute: () => '次数', value: '0', validationMessage: '最小为 1' }
  drawer.querySelectorAll = selector => selector.startsWith('input') ? [invalid, { ...invalid, willValidate: false }] : []
  const rows = [{ row: {} }]
  const issues = selectAxisHealth({ rows, ...measureAxis(viewport, drawer, 0) })
  assert.deepEqual(codes(issues), ['table-width', 'invalid-input', 'lane-width', 'drawer-width', 'unsaved'])
  assert.match(issues[1].evidence, /次数 = 0/)
  assert.deepEqual(selectAxisHealth({ rows, layout: { viewport: 1000, table: 3000, drawer: 0, segmentTable: 650 } }), [])
  assert.deepEqual(codes(inspect({ times: 0 }, {})), ['invalid-input'])
  assert.deepEqual(codes(inspect({ times: 1 }, {})), [])
})

test('定位候选展开折叠区，按完整 id 选中控件且不执行任意 CSS', () => {
  const target = { getAttribute: () => 'x"[y]', scrollIntoView() { this.scrolled = true } }
  const details = target.parentElement = { tagName: 'DETAILS', querySelectorAll: () => [target] }
  const root = { querySelector: selector => { assert.equal(selector, '.row-buff-overrides'); return details } }
  highlightIssue(root, { section: 'candidate', key: 'x"[y]' })
  assert.ok(details.open && target.scrolled)
})
