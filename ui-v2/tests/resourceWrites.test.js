import assert from 'node:assert/strict'
import test from 'node:test'
import { runInThisContext } from 'node:vm'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer } from './helpers/componentHost.js'
import { legacySources } from '../build/legacySource.js'
import { factorySource } from '../build/factorySource.js'
import { getPresetInput, getRowSettings, simulateAxis } from '../src/engine/bridge.js'

test('尘微之声按实际入账记录，第二次生成只记上限内的 20 点', () => {
  const input = getPresetInput('plan_zanfei')
  input.rows[6].cw = 0
  const result = simulateAxis({ ...input, resourceRules: { a02: 80, a03: 80 } })
  const writes = result.resourceStateLedger.filter(r => [11, 13].includes(r.rowIndex))
    .flatMap(r => r.writes).filter(w => w.key === 'cw')
  assert.deepEqual(writes.map(w => [w.operation, w.before, w.after]), [['gain', 0, 80], ['gain', 80, 100]])
})

const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...extra })
const snow = { version: 1, team: { main: '绯雪', sub1: null, sub2: null }, rows: [row(1, '绯雪', 'a01')] }

// 只在内存追加两条测试规则，沿生产 _steps → _set 结算。两臂快照相同，逐笔必须不同。
test('同拍先加后扣净零，摘规则无事件，行检查器保留顺序且旧快照不补造', async t => {
  const sources = legacySources()
  sources.data.push(`window.DATA_STATES.绯雪.rules.unshift({on:'hit',phase:'pre',gain:{雪锈:1}},
    {on:'hit',phase:'pre',take:{雪锈:1}})`)
  const result = runInThisContext(`(${factorySource(sources)})`)().calculate(structuredClone(snow))
  const record = result.resourceStateLedger[0]
  const plain = simulateAxis(snow).resourceStateLedger[0]
  assert.deepEqual(record.delta, plain.delta)
  assert.equal(plain.writes.some(w => w.key === '雪锈'), false)
  const writes = record.writes.filter(w => w.key === '雪锈')
  assert.deepEqual(writes.map(w => [w.t, w.phase, w.operation, w.before, w.after, w.delta]),
    [[1, 'pre', 'gain', 1, 2, 1], [1, 'pre', 'take', 2, 1, -1]])
  assert.ok(writes[0].order < writes[1].order)
  const server = await componentServer(t)
  const { default: Section } = await server.ssrLoadModule('/src/rotation/ResourceFlowSection.vue.test-client.js')
  const settings = getRowSettings(snow, 0, simulateAxis(snow))
  const render = records => renderToString(createSSRApp(Section, { settings, records, rowIndex: 0 }))
  const html = await render([record])
  assert.match(html, /1 → 2（\+1）.*生成.*2 → 1（-1）.*消耗/s)
  const old = await render([{ ...record, writes: undefined, delta: { 绯雪: { 雪锈: -1 } } }])
  assert.match(old, /逐笔变化未记录/)
  assert.doesNotMatch(old, /data-resource-write=/)
})

test('队友胶卷消耗归到触发动作拍，行检查器同区显示角色与类型', async t => {
  const input = { version: 1, team: { main: '绯雪', sub1: '洛瑟菈', sub2: null },
    rows: [row(1.48, '绯雪', 'a03'), row(1.6, '洛瑟菈', 'a02')] }
  const result = simulateAxis(input)
  const record = result.resourceStateLedger.find(item => item.rowIndex === 0)
  const write = record.writes.find(item => item.actor === '洛瑟菈' && item.key === 'juan')
  assert.deepEqual([write.operation, write.before, write.after, write.t, write.eventActor, write.skill, write.trigger],
    ['take', 10, 9, 1.48, '绯雪', 'a03', 'effects'])
  const server = await componentServer(t)
  const { default: Section } = await server.ssrLoadModule('/src/rotation/ResourceFlowSection.vue.test-client.js')
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const settings = getRowSettings(input, 0, result)
  const html = await renderToString(createSSRApp(Section, { settings, records: result.resourceStateLedger,
    rowIndex: 0, names: new Map([['绯雪', '绯雪'], ['洛瑟菈', '洛瑟菈']]), save: () => '' }))
  assert.match(html, /data-row-resource-section/)
  assert.match(html, /洛瑟菈 · 胶卷/)
  assert.match(html, /10 → 9（-1）/)
  assert.match(html, /data-resource-owner="洛瑟菈"/)
  assert.match(html, />消耗</)
  const form = await renderToString(createSSRApp(Form, { row: input.rows[0], settings,
    apply: () => '', saveResources: () => ({ count: 0 }) }))
  assert.doesNotMatch(form, /data-row-resource-section/, '资源异常/规则区只保留在合并账本入口')
})

test('今汐预设折枝墨鹤延迟入账两笔，归命中拍且不重复记到下一动作', () => {
  const result = simulateAxis(getPresetInput('plan_jin'))
  const ledger = result.resourceStateLedger
  const writes = ledger.flatMap(r => r.writes.filter(w => w.t === 14.8 && w.key === '韶光')
    .map(w => [r.t, w.eventActor, w.skill, w.actor, w.operation, w.before, w.after]))
  assert.deepEqual(writes, [[14.8, '折枝', 'a11', '今汐', 'passive', 0, 1], [14.8, '折枝', 'a11', '今汐', 'passive', 1, 3]])
  assert.equal(Math.round(result.total), 1134033)
})

test('异常处置、手填和自动变化分别留痕，行末覆盖不补猜时刻', () => {
  const chr = '布兰特'
  const input = { version: 1, team: { main: chr, sub1: '守岸人', sub2: '穗穗' }, rows: [row(1, chr, 'a01'),
    row(2, chr, 'a11', { resourceStateOverrides: { before: { 喝彩: 1 }, after: { 喝彩: 5 } },
      resourceFixes: [{ res: '喝彩', mode: 'manual', amount: 30 }] })] }
  const writes = simulateAxis(input).resourceStateLedger[1].writes.filter(w => w.key === '喝彩')
  // 处置后的 30 点仍被生产 hit/pre take 全部消耗，不能因处置前有覆盖就省略这一笔。
  assert.deepEqual(writes.map(w => [w.operation, w.t, w.after]),
    [['before', 2, 1], ['fix', 2, 30], ['take', 2, 0], ['after', null, 5]])
  assert.equal(writes[2].delta, -30)
})
