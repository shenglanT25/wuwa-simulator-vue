import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { buildTeamMatrix, buildTeamMatrixAsync } from '../src/analysis/teamMatrix.js'
import { getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { selectTimingSummary } from '../src/rotation/axisTiming.js'
import { filterTeamMatrix, matrixPointSelector, matrixRowSelector, rankTeamMatrix, sortTeamMatrix, teamMatrixCsv } from '../src/analysis/teamMatrixView.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const members = [
  { slot: 'main', key: 'a', name: '甲' },
  { slot: 'sub1', key: 'b', name: '乙' },
  { slot: 'sub2', key: 'c', name: '丙' },
]
const fixture = () => ({
  version: 1, team: { main: 'a', sub1: 'b', sub2: 'c' },
  cardChain: { key: 'a', value: 2 }, mateChains: { b: 3, c: 4 },
  loadout: { a: { chain: 2, weapon: 5, set: 'keep-a' }, b: { chain: 3, weapon: 1 }, c: { chain: 4, weapon: 5 } },
  rows: [], axisTiming: { practicalDuration: 10, loopStart: 0, loopEnd: 5 },
})
function mockRuntime(captured = []) {
  return {
    getTeamViewFn: input => { assert.deepEqual(input.team, fixture().team); return members },
    simulateAxisFn: input => {
      captured.push(input)
      const total = input.loadout.a.chain * 10 + input.loadout.b.chain * 20 + input.loadout.c.chain * 30
      return { total, duration: 20 }
    },
    selectTimingSummaryFn: result => ({ practicalDamage: result.total, overtimeDamage: 0,
      loopDamage: result.total / 2, totalDamage: result.total,
      practicalDps: result.total / 10, loopDps: result.total / 10, idealDps: result.total / 20 }),
  }
}
const metricKeys = ['practicalDamage', 'loopDamage', 'idealDamage', 'practicalDps', 'loopDps', 'idealDps']

test('42 变体完整覆盖 3 人 × 0–6 链 × 1/5 阶，且每次只改一人', () => {
  const input = fixture()
  const before = JSON.stringify(input)
  const captured = []
  const rows = buildTeamMatrix(input, mockRuntime(captured))
  assert.equal(rows.length, 42)
  assert.equal(captured.length, 43, '42 变体加 1 次当前基准')
  for (const member of members) {
    const own = rows.filter(row => row.memberKey === member.key)
    assert.equal(own.length, 14)
    assert.deepEqual(own.map(row => `${row.chain}:${row.weapon}`), Array.from({ length: 7 }, (_, chain) => [`${chain}:1`, `${chain}:5`]).flat())
  }
  for (const [index, row] of rows.entries()) {
    const variant = captured[index + 1]
    assert.ok(variant, row.key)
    for (const member of members) {
      if (member.key === row.memberKey) continue
      assert.deepEqual(variant.loadout[member.key], input.loadout[member.key], `${row.key} 不应改 ${member.key}`)
    }
    assert.equal(row.baselineDelta, row.practicalDamage - 200)
  }
  assert.equal(JSON.stringify(input), before, '构造变体不得修改当前输入')
})

test('主角色写 cardChain、队友写 mateChains，并同步 loadout 防覆盖', () => {
  const captured = []
  const rows = buildTeamMatrix(fixture(), mockRuntime(captured))
  const main = captured.find(item => item.cardChain.value === 0 && item.loadout.a.chain === 0 && item.loadout.a.weapon === 1)
  assert.ok(main)
  assert.deepEqual(main.mateChains, { b: 3, c: 4 })
  assert.equal(main.loadout.a.set, 'keep-a')
  const mate = captured.find(item => item.mateChains.b === 6 && item.loadout.b.chain === 6 && item.loadout.b.weapon === 5)
  assert.ok(mate)
  assert.equal(mate.cardChain.value, 2)
  assert.equal(mate.mateChains.c, 4)
  assert.equal(mate.loadout.a.chain, 2)
  assert.equal(rows.find(row => row.key === 'b:c6:w5').memberName, '乙')

  const preset = getPresetInput('plan_jin')
  const mainOnly = getTeamView({ ...preset, cardChain: { key: 'jin', value: 6 }, loadout: { jin: { chain: 0 } } })
  const mainSynced = getTeamView({ ...preset, cardChain: { key: 'jin', value: 6 }, loadout: { jin: { chain: 6 } } })
  assert.equal(mainOnly.find(member => member.key === 'jin').chain, 0, '旧 loadout 会覆盖单独 cardChain')
  assert.equal(mainSynced.find(member => member.key === 'jin').chain, 6, '同步 loadout 后链数真生效')
})

test('真实生产件生成 42 条有限指标，baselineDelta 算术正确且无时间轴安全回退', () => {
  const input = getPresetInput('plan_jin')
  const baseline = selectTimingSummary(simulateAxis(input), input).practicalDamage
  const rows = buildTeamMatrix(input)
  assert.equal(rows.length, 42)
  for (const row of rows) {
    for (const key of metricKeys) assert.ok(Number.isFinite(row[key]), `${row.key}.${key}`)
    assert.equal(row.baselineDelta, row.practicalDamage - baseline)
    assert.equal(row.idealDamage, row.practicalDamage + row.overtimeDamage)
    assert.equal(row.loopDamage, 0)
    assert.equal(row.loopDps, 0)
  }
  assert.equal(rows.find(row => row.key === 'jin:c0:w1').baselineDelta, 0)
})

test('异步模型每 2 条让出主线程并报告最终进度', async () => {
  const progress = []
  const rows = await buildTeamMatrixAsync(fixture(), { ...mockRuntime(), onProgress: value => progress.push(value) })
  assert.equal(rows.length, 42)
  assert.equal(progress.length, 21)
  assert.deepEqual(progress.map(value => value.completed), Array.from({ length: 21 }, (_, index) => (index + 1) * 2))
  assert.deepEqual(progress.at(-1), { completed: 42, total: 42, current: '丙' })
})

test('异步模型入口与最终让出后都尊重取消信号', async () => {
  const preaborted = new AbortController()
  preaborted.abort()
  let calls = 0
  const runtime = mockRuntime()
  const original = runtime.simulateAxisFn
  runtime.simulateAxisFn = input => { calls++; return original(input) }
  await assert.rejects(buildTeamMatrixAsync(fixture(), { ...runtime, signal: preaborted.signal }), error => error.name === 'AbortError')
  assert.equal(calls, 0, '入口已取消时不应先跑基准模拟')
  const finalAbort = new AbortController()
  await assert.rejects(buildTeamMatrixAsync(fixture(), { ...mockRuntime(), signal: finalAbort.signal,
    onProgress: value => { if (value.completed === 42) finalAbort.abort() } }), error => error.name === 'AbortError')
})

test('排行、筛选、排序与 CSV 表头/42 行契约', () => {
  const rows = rankTeamMatrix(buildTeamMatrix(fixture(), mockRuntime()), 'practicalDamage')
  assert.equal(rows.find(row => row.rank === 1).practicalDamage, Math.max(...rows.map(row => row.practicalDamage)))
  assert.equal(filterTeamMatrix(rows, 'b').length, 14)
  assert.deepEqual(sortTeamMatrix(rows, 'chain', 'desc').slice(0, 6).map(row => row.chain), Array(6).fill(6))
  const csv = teamMatrixCsv(sortTeamMatrix(rows))
  const lines = csv.trimEnd().split('\r\n')
  assert.equal(lines.length, 43)
  for (const label of ['排名', '角色', '链数', '武器阶', '实战总伤', '循环总伤', '理想总伤', '实战 DPS', '循环 DPS', '理想 DPS', '相对基准']) assert.ok(lines[0].includes(label), label)
  assert.equal(lines[1].split(',').length, 12)
})

test('SVG 图表渲染 42 点、3 个 14 点角色分组，点击发出 select', async t => {
  const server = await componentServer(t)
  const { default: TeamMatrixChart } = await server.ssrLoadModule('/src/analysis/TeamMatrixChart.vue')
  const variants = buildTeamMatrix(fixture(), mockRuntime())
  const html = await renderToString(createSSRApp(TeamMatrixChart, { variants, metric: 'practicalDamage', metricLabel: '实战总伤' }))
  assert.equal((html.match(/<circle\b/g) ?? []).length, 42)
  assert.equal((html.match(/data-member-group=/g) ?? []).length, 3)
  for (const group of [0, 1, 2]) assert.equal((html.match(new RegExp(`data-group="${group}"`, 'g')) ?? []).length, 14)
  assert.match(html, /width="1120"/)
  assert.match(html, /height="380"/)
  const chartSource = readFileSync(new URL('../src/analysis/TeamMatrixChart.vue', import.meta.url), 'utf8')
  assert.match(chartSource, /circle:focus-visible[^\n]*stroke-width: 5[^\n]*drop-shadow/)
  const multi = await renderToString(createSSRApp(TeamMatrixChart, { variants,
    series: [{ key: 'short', name: '短序列', variants: variants.slice(0, 2) }, { key: 'full', name: '全量', variants }] }))
  assert.equal((multi.match(/<circle\b/g) ?? []).length, 44)
  assert.match(multi, /全量/)
  assert.match(multi, /短序列/)
  assert.match(multi, /data-series="full"[\s\S]*?cx="1096"/, '长序列末点对齐共同横轴右端且不越界')

  const { default: ClientChart } = await server.ssrLoadModule('/src/analysis/TeamMatrixChart.vue.test-client.js')
  const selected = []
  const find = mountComponent(t, ClientChart, { variants, onSelect: point => selected.push(point) })
  const point = find(node => node.tag === 'circle')
  assert.ok(point)
  point.props.onClick()
  assert.equal(selected.length, 1)
  assert.equal(selected[0].key, variants[0].key)
})

test('App 顶部入口与面板控件/手机卡片契约', () => {
  const app = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.match(app, /<TeamMatrixView :snapshot="current" \/>/)
  const view = readFileSync(new URL('../src/analysis/TeamMatrixView.vue', import.meta.url), 'utf8')
  for (const text of ['养成对比', '开始计算', '取消', '角色筛选', '导出当前表格 CSV', 'team-matrix-cards', '@select="selectPoint"', 'data-team-matrix-row']) assert.ok(view.includes(text), text)
  assert.doesNotMatch(view, /card-chain|mate-chains/)
  const css = readFileSync(new URL('../src/analysis/teamMatrix.css', import.meta.url), 'utf8')
  assert.match(css, /\.team-matrix-table \{[^}]*table-layout: auto/)
  assert.match(css, /\.team-matrix-dialog \.team-matrix-controls select[^}]*margin-inline-start: 0[^}]*max-width: none/)
})

test('输入切换取消旧任务并重置筛选，表图定位使用可见目标', () => {
  const view = readFileSync(new URL('../src/analysis/TeamMatrixView.vue', import.meta.url), 'utf8')
  assert.match(view, /watch\(signature,[\s\S]*?cancel\(\)[\s\S]*?memberFilter\.value = 'all'/)
  assert.match(view, /run\.signal\.aborted \|\| controller !== run/)
  assert.match(view, /selectRow\(row\)[\s\S]*?matrixPointSelector\(row\.key\)[\s\S]*?scrollIntoView/)
  assert.match(view, /selectPoint\(point\)[\s\S]*?memberFilter\.value = 'all'[\s\S]*?matrixRowSelector\(point\.key, mobile\)/)
  assert.equal(matrixPointSelector('a:c0:w1'), '.team-matrix-chart [data-key="a:c0:w1"]')
  assert.equal(matrixRowSelector('a:c0:w1'), '.team-matrix-table [data-team-matrix-row="a:c0:w1"]')
  assert.equal(matrixRowSelector('a:c0:w1', true), '.team-matrix-cards [data-team-matrix-row="a:c0:w1"]')
})
