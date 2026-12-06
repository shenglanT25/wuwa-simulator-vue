import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parse } from 'postcss'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { annotateAxisOrder, countMovedRows, sortNoticeMessage } from '../src/rotation/axisOrder.js'
import { sortRowsByTime } from '../src/rotation/rotationSegments.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { getPresetInput } from '../src/engine/bridge.js'

const read = name => readFileSync(new URL(`../src/rotation/${name}`, import.meta.url), 'utf8')

function displayItems() {
  return [
    { kind: 'row', key: 'skill', t: 1.1, order: 0, row: { rowIndex: 0, chr: 'jin', skill: 'a1' } },
    { kind: 'auto', key: 'followup', t: 1.15, order: 1, hit: { idx: 0, t: 1.15 } },
    { kind: 'row', key: 'event', t: 1.2, order: 1, row: { rowIndex: 1, chr: 'jin', event: 'fieldEnter' } },
    { kind: 'row', key: 'marker', t: 1.3, order: 2, row: { rowIndex: 2, chr: 'jin', skill: '进战' } },
    { kind: 'row', key: 'single', t: 2, order: 3, row: { rowIndex: 3, chr: 'jin', skill: 'a2' } },
  ]
}

test('同一秒的技能／事件／标记按轴序编号，派生小行只延伸连接线不占序号', () => {
  const source = displayItems()
  const result = annotateAxisOrder(source)
  assert.deepEqual(result.slice(0, 4).map(item => [item.orderGroup, item.orderPosition, item.orderCount, item.orderEdge]), [
    [1, 1, 3, 'start'],
    [1, 0, 3, 'middle'],
    [1, 2, 3, 'middle'],
    [1, 3, 3, 'end'],
  ])
  assert.match(result[0].orderTitle, /同一秒（1–2 秒）共 3 个轴行/)
  assert.match(result[0].orderTitle, /第 1 步是同刻第 1 位/)
  assert.equal(result[1].orderTitle, '', '派生小行不冒充可编辑轴行序号')
  assert.equal(result[4].orderCount, undefined, '单行秒段不显示同刻标记')
  assert.equal(source[0].orderGroup, undefined, '展示注解不得写回输入项')
})

test('时间排序稳定保留同刻轴序，位置变化与轻提示都有明确判据', () => {
  const rows = [{ key: 'a', t: 1 }, { key: 'b', t: 1 }, { key: 'c', t: 0.5 }]
  assert.deepEqual(sortRowsByTime(rows).map(row => row.key), ['c', 'a', 'b'])
  assert.equal(countMovedRows(['a', 'b', 'c'], ['c', 'a', 'b']), 3)
  assert.equal(countMovedRows(['a', 'b', 'c'], ['a', 'b', 'c']), 0)
  assert.match(sortNoticeMessage(3), /3 行位置变化/)
  assert.match(sortNoticeMessage(3), /同一秒内仍按轴内先后顺序执行/)
  assert.equal(sortNoticeMessage(0), '', '顺序未变化时不弹轻提示')
})

test('排序store按原始轴输入统计位置变化，同刻相对顺序不变', () => {
  const team = createTeamStore()
  const input = getPresetInput('plan_jin_60s_ref')
  const sameSecond = input.rows.filter(row => row.t === 3.3).map(row => row.skill)
  assert.equal(team.restoreInput(input), true, team.error.value)
  const rotation = createRotationStore(team)
  assert.equal(rotation.sortByTime(), true, team.error.value)
  assert.ok(rotation.getSortMoved() > 0, '乱序轴排序后必须记录位置变化')
  assert.deepEqual(team.current.value.input.rows.filter(row => row.t === 3.3).map(row => row.skill), sameSecond)
  assert.equal(rotation.sortByTime(), true, team.error.value)
  assert.equal(rotation.getSortMoved(), 0, '已排好序时不再提示变化')
})

test('桌面与手机都渲染同刻序号、连接边界和说明入口', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: RotationView } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const rows = [
    { key: 'r1', rowIndex: 0, t: 1.1, chr: 'jin', skill: 'a1', direct: 10, hitCount: 1 },
    { key: 'r2', rowIndex: 1, t: 1.2, chr: 'jin', event: 'fieldEnter', direct: 0, hitCount: 0 },
    { key: 'r3', rowIndex: 2, t: 1.3, chr: 'jin', skill: '进战', direct: 0, hitCount: 0 },
  ]
  const props = {
    rows, names: new Map([['jin', '今汐']]),
    members: [{ key: 'jin', name: '今汐', skills: [{ id: 'a1', name: '普攻', group: '普攻分支' }] }],
    result: { rows: [], direct: 10, effect: 0, hits: [], autoSources: [] }, rotation: {},
  }
  const previous = globalThis.matchMedia
  let desktop = false
  globalThis.matchMedia = () => ({ matches: desktop })
  t.after(() => {
    if (previous === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = previous
  })
  for (desktop of [false, true]) {
    const html = await renderToString(createSSRApp(RotationView, props))
    assert.match(html, /同刻 1\/3 · 按轴内顺序/)
    assert.equal((html.match(/class="axis-order-badge"/g) ?? []).length, 3)
    for (const label of ['1/3', '2/3', '3/3']) assert.ok(html.includes(`>${label}</span>`), `缺少同刻序号 ${label}`)
    for (const edge of ['start', 'middle', 'end']) assert.ok(html.includes(`data-order-edge="${edge}"`), `缺少连接线边界 ${edge}`)
    assert.match(html, /同一秒（1–2 秒）共 3 个轴行/)
    assert.match(html, desktop ? /<table[^>]*class="rotation-table"/ : /<ol[^>]*class="rotation-cards"/)
  }
})

test('同刻连接线不参与行高，排序轻提示已接入展示层', () => {
  const clarity = parse(read('axisRowClarity.css'))
  const selectors = []
  clarity.walkRules(rule => selectors.push(rule.selector))
  assert.ok(selectors.includes('.axis-order-badge'))
  assert.ok(selectors.includes('.rotation-table tr[data-order-edge] td:first-child'))
  assert.ok(selectors.includes('.rotation-cards li[data-order-edge]'))
  for (const edge of ['start', 'middle', 'end']) {
    assert.ok(selectors.includes(`.rotation-table tr[data-order-edge="${edge}"] td:first-child::before`))
    assert.ok(selectors.includes(`.rotation-cards li[data-order-edge="${edge}"]::before`))
  }
  const rotation = parse(read('rotation.css'))
  let firstWidth = null
  rotation.walkRules(rule => {
    if (rule.selector === '.rotation-table th:first-child') firstWidth = rule.nodes.find(node => node.prop === 'width')?.value
  })
  assert.equal(firstWidth, '4.5rem', '步号与同刻序号并排但不挤压行高')
  const view = read('RotationView.vue')
  const actions = read('useAxisEditActions.js')
  assert.match(view, /annotateAxisOrder\(list\.sort/)
  assert.match(actions, /sortNoticeMessage\(props\.rotation\.getSortMoved\(\)\)/)
  assert.match(view, /class="sort-notice"/)
})
