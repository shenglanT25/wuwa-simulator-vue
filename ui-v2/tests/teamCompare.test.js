import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSSRApp, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { buildTeamCompareAsync, buildTeamComparePreview, defaultTeamCompareConfig, describeTeams, teamCompareCacheKey, teamCompareConfigKey, teamConfigForTeam } from '../src/analysis/teamCompare.js'
import { TEAM_COMPARE_COLUMNS, filterTeamCompare, formatTeamCompareCell, rankTeamCompare, sortTeamCompare, teamCompareChartSeries, teamCompareCsv, teamComparePointSelector, teamCompareRowSelector } from '../src/analysis/teamCompareView.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { useTeamCompareConfigs } from '../src/analysis/useTeamCompareConfigs.js'

const teamMembers = [
  { slot: 'main', key: 'a', name: '甲' },
  { slot: 'sub1', key: 'b', name: '乙' },
  { slot: 'sub2', key: 'c', name: '丙' },
]
const teamInput = (tag = '', score = 0) => ({
  version: 1, teamTag: tag, score, team: { main: 'a', sub1: 'b', sub2: 'c' },
  cardChain: { key: 'a', value: 2 }, mateChains: { b: 3, c: 4 },
  loadout: { a: { chain: 2, weapon: 5 }, b: { chain: 3, weapon: 1 }, c: { chain: 4, weapon: 5 } },
  rows: [], axisTiming: { practicalDuration: 10, loopStart: 0, loopEnd: 5 },
})
const candidatesOf = (entries, source = 'plan') => entries.map(([name, input]) => ({
  id: `${source}:${name}`, key: `${source}:${name}`, name, source, sourceLabel: { preset: '预设', plan: '自建', draft: '当前草稿' }[source],
  input, team: '甲 / 乙 / 丙',
}))
const metricTotal = input => {
  const cfg = key => input.loadout?.[key] ?? {}
  const a = cfg('a')
  const b = cfg('b')
  const c = cfg('c')
  return (Number(input.score) || 0) * 1000 + (Number(input.teamTag === 'B')) * 1000
    + (a.chain ?? 0) * 10 + (b.chain ?? 0) * 20 + (c.chain ?? 0) * 30 + (a.weapon ?? 1) + (b.weapon ?? 1) + (c.weapon ?? 1)
}
function mockRuntime(captured = []) {
  return {
    getTeamViewFn: input => {
      if (input.badTeam) throw new Error('当前队伍需要 3 名成员')
      assert.deepEqual(input.team, teamInput().team)
      return teamMembers
    },
    simulateAxisFn: input => { captured.push(input); return { total: metricTotal(input), duration: 20 } },
    selectTimingSummaryFn: result => ({ practicalDamage: result.total, overtimeDamage: 0, loopDamage: result.total / 2,
      totalDamage: result.total, practicalDps: result.total / 10, loopDps: result.total / 10, idealDps: result.total / 20 }),
  }
}
// 3 个定量 + 自定义链子集 ⇒ 3 × 4 × 2 = 24 个变体／队（与养成对比同一套 teamMatrixConfig 语义）
const config = () => ({ fixed: { 'main.weapon': 1, 'sub1.weapon': 1, 'sub2.chain': 4 },
  chainValues: { 'main.chain': [0, 1, 2], 'sub1.chain': [1, 3, 5, 6] } })
const allFixed = () => ({ fixed: { 'main.chain': 0, 'main.weapon': 1, 'sub1.chain': 0, 'sub1.weapon': 1, 'sub2.chain': 0, 'sub2.weapon': 1 }, chainValues: {} })
const hugeConfig = () => ({ fixed: { 'main.weapon': 1, 'sub1.weapon': 5, 'sub2.weapon': 1 },
  chainValues: { 'main.chain': [0, 1, 2, 3, 4, 5], 'sub1.chain': [0, 1, 2, 3, 4, 5, 6], 'sub2.chain': [0, 1, 2, 3, 4, 5, 6] } })
const textOf = node => node.tag === '#text' ? node.text : (node.text || node.children.map(textOf).join(''))

test('2 支候选队伍各生成 24 行、globalKey 唯一且横轴按变体序号对齐', async () => {
  const teamA = teamInput('')
  const teamB = teamInput('B')
  const candidates = [...candidatesOf([['A', teamA]]), ...candidatesOf([['B', teamB]])]
  const before = JSON.stringify([teamA, teamB])
  const { rows, summaries, errors } = await buildTeamCompareAsync(candidates, config(), mockRuntime())
  assert.deepEqual(errors, [])
  assert.equal(rows.length, 48)
  assert.equal(summaries.length, 2)
  assert.equal(new Set(rows.map(row => row.globalKey)).size, 48)
  assert.equal(JSON.stringify([teamA, teamB]), before, '候选输入不得被改写')
  const rowsA = rows.filter(row => row.teamKey === 'plan:A')
  const rowsB = rows.filter(row => row.teamKey === 'plan:B')
  assert.equal(rowsA.length, 24)
  assert.equal(rowsB.length, 24)
  assert.deepEqual(rowsA.map(row => row.variantIndex), Array.from({ length: 24 }, (_, index) => index + 1))
  assert.deepEqual(rowsA.map(row => row.globalKey), rowsA.map(row => `plan:A#${row.variantIndex}`))
  assert.equal(new Set(rowsA.map(row => row.variantKey)).size, 24, '队内原始 key 仍唯一')
  for (const index of [1, 12, 24]) {
    const group = rows.filter(row => row.variantIndex === index)
    const configs = new Set(group.map(row => `${row.mainChain}:${row.mainWeapon}:${row.sub1Chain}:${row.sub1Weapon}:${row.sub2Chain}:${row.sub2Weapon}`))
    assert.equal(configs.size, 1, `变体序号 ${index} 在两队之间必须对齐`)
  }
  assert.deepEqual(rowsA.map(row => row.source), Array(24).fill('plan'))
  assert.deepEqual(rowsA.map(row => row.sourceLabel), Array(24).fill('自建'))
  assert.equal(rowsA[0].teamName, 'A')
})

test('共享 teamMatrixConfig 逐队生效，且队伍成员键/名字随该队伍', async () => {
  const captured = []
  await buildTeamCompareAsync([...candidatesOf([['A', teamInput('')]]), ...candidatesOf([['B', teamInput('B')]])], config(), mockRuntime(captured))
  const variantsA = captured.filter(input => input.teamTag !== 'B' && input.loadout.a.weapon === 1)
  const variantsB = captured.filter(input => input.teamTag === 'B' && input.loadout.a.weapon === 1)
  assert.equal(variantsA.length, 24)
  assert.equal(variantsB.length, 24)
  for (const input of [...variantsA, ...variantsB]) {
    assert.equal(input.loadout.a.weapon, 1, '主C 武器阶定量 1')
    assert.equal(input.loadout.b.weapon, 1, '1号副C 武器阶定量 1')
    assert.equal(input.loadout.c.chain, 4, '2号副C 链数定量 4')
    assert.ok([0, 1, 2].includes(input.loadout.a.chain))
    assert.ok([1, 3, 5, 6].includes(input.loadout.b.chain))
    assert.ok([1, 5].includes(input.loadout.c.weapon))
    assert.equal(input.cardChain.value, input.loadout.a.chain)
    assert.equal(input.mateChains.b, input.loadout.b.chain)
    assert.equal(input.mateChains.c, input.loadout.c.chain)
  }
  const { rows } = await buildTeamCompareAsync([...candidatesOf([['A', teamInput('')]])], config(), mockRuntime())
  assert.deepEqual(rows[0].teamMemberKeys, ['a', 'b', 'c'])
  assert.deepEqual(rows[0].teamMemberNames, ['甲', '乙', '丙'])
})

test('队伍汇总：当前实战总伤取现有配置，最高值/最佳变体/提升逐项自洽', async () => {
  const candidates = [...candidatesOf([['A', teamInput('')]]), ...candidatesOf([['B', teamInput('B')]])]
  const { rows, summaries } = await buildTeamCompareAsync(candidates, config(), mockRuntime())
  assert.equal(summaries.length, 2)
  for (const summary of summaries) {
    const teamRows = rows.filter(row => row.teamKey === summary.teamKey)
    const input = summary.teamKey === 'plan:A' ? teamInput('') : teamInput('B')
    assert.equal(summary.variantCount, 24)
    assert.equal(summary.currentPracticalDamage, metricTotal(input))
    const best = metric => Math.max(...teamRows.map(row => row[metric]))
    assert.equal(summary.bestPracticalDamage, best('practicalDamage'))
    assert.equal(summary.bestLoopDamage, best('loopDamage'))
    assert.equal(summary.bestIdealDamage, best('idealDamage'))
    assert.equal(summary.improvement, summary.bestPracticalDamage - summary.currentPracticalDamage)
    const bestRow = teamRows.find(row => row.variantIndex === summary.bestPracticalVariantIndex)
    assert.equal(bestRow.practicalDamage, summary.bestPracticalDamage)
    assert.equal(teamRows.find(row => row.variantIndex === summary.bestLoopVariantIndex).loopDamage, summary.bestLoopDamage)
    assert.equal(teamRows.find(row => row.variantIndex === summary.bestIdealVariantIndex).idealDamage, summary.bestIdealDamage)
    assert.match(summary.bestPracticalVariant, /主C \d+链\/\d+阶 · 1号副C \d+链\/\d+阶 · 2号副C \d+链\/\d+阶/)
  }
  assert.equal(summaries[0].currentPracticalDamage, 211)
  assert.equal(summaries[1].currentPracticalDamage, 1211)
  assert.equal(summaries[0].memberKeys.join(','), 'a,b,c')
})

test('缓存：相同队伍+配置第二次 0 次 simulate；配置变化才重新计算', async () => {
  const captured = []
  const runtime = mockRuntime(captured)
  const cache = new Map()
  const candidates = [candidatesOf([['A', teamInput('')]])[0]]
  const first = await buildTeamCompareAsync(candidates, config(), { ...runtime, cache })
  assert.equal(captured.length, 25, '基准 1 次 + 24 个变体')
  const firstCalls = captured.length
  const second = await buildTeamCompareAsync(candidates, config(), { ...runtime, cache })
  assert.equal(captured.length, firstCalls, '第二次命中缓存，不重复 simulate')
  assert.equal(JSON.stringify(second.rows), JSON.stringify(first.rows))
  assert.equal(JSON.stringify(second.summaries), JSON.stringify(first.summaries))
  assert.equal(teamCompareConfigKey(config()), teamCompareConfigKey({ fixed: { 'sub2.chain': 4, 'sub1.weapon': 1, 'main.weapon': 1 }, chainValues: { 'sub1.chain': [6, 3, 1, 5, 1], 'main.chain': [2, 0, 1] } }), '配置签名与键序/重复值无关')
  assert.notEqual(teamCompareCacheKey(teamInput(''), config()), teamCompareCacheKey(teamInput('B'), config()))
  await buildTeamCompareAsync(candidates, { ...config(), fixed: { ...config().fixed, 'sub2.chain': 5 } }, { ...runtime, cache })
  assert.equal(captured.length, firstCalls + 25, '配置变化后必须重新计算')
})

test('取建立即停止：预取消 0 次 simulate，中途取消抛 AbortError 且不返回半成品、不污染缓存', async () => {
  const preaborted = new AbortController()
  preaborted.abort()
  const preCaptured = []
  await assert.rejects(buildTeamCompareAsync([candidatesOf([['A', teamInput('')]])[0]], config(), { ...mockRuntime(preCaptured), signal: preaborted.signal }),
    error => error.name === 'AbortError')
  assert.equal(preCaptured.length, 0)
  const captured = []
  const cache = new Map()
  const abort = new AbortController()
  let reported = 0
  await assert.rejects(buildTeamCompareAsync([candidatesOf([['A', teamInput('')]])[0]], config(), { ...mockRuntime(captured), cache, signal: abort.signal,
    onProgress: value => { reported = Math.max(reported, value.completed); if (value.completed >= 12) abort.abort() } }),
  error => error.name === 'AbortError')
  assert.ok(reported >= 12 && reported < 24, `取消点应为半程，实际 ${reported}`)
  assert.ok(captured.length < 25, '取消后不得继续算完 24 个变体')
  assert.equal(cache.size, 0, '取消不得缓存半份结果')
})

test('排行/筛选/排序/CSV：全局排名、按队伍与角色筛选、表头排序与 0 阶原值', async () => {
  const rows = (await buildTeamCompareAsync([...candidatesOf([['A', teamInput('')]]), ...candidatesOf([['B', teamInput('B')]])], config(), mockRuntime())).rows
  const ranked = rankTeamCompare(rows, 'practicalDamage')
  assert.equal(ranked.find(row => row.rank === 1).practicalDamage, Math.max(...rows.map(row => row.practicalDamage)))
  assert.deepEqual(ranked.map(row => row.rank).sort((left, right) => left - right), Array.from({ length: 48 }, (_, index) => index + 1))
  assert.equal(filterTeamCompare(rows, { team: 'plan:A' }).length, 24)
  assert.equal(filterTeamCompare(rows, { character: 'b' }).length, 48)
  assert.equal(filterTeamCompare(rows, { team: 'plan:B', character: 'b' }).length, 24)
  assert.equal(filterTeamCompare(rows, { character: 'zz' }).length, 0)
  assert.deepEqual(sortTeamCompare(rows, 'mainChain', 'desc').slice(0, 16).map(row => row.mainChain), Array(16).fill(2))
  const csv = teamCompareCsv(sortTeamCompare(ranked))
  const lines = csv.trimEnd().split('\r\n')
  assert.equal(lines.length, 49)
  assert.equal(lines[0].split(',').length, TEAM_COMPARE_COLUMNS.length)
  for (const label of ['排名', '队伍', '来源', '变体序号', '主C链数', '2号副C武器阶', '实战总伤', '超时总伤', '相对基准']) assert.ok(lines[0].includes(label), label)
  assert.ok(lines.slice(1).every(line => line.split(',').length === TEAM_COMPARE_COLUMNS.length))
  assert.equal(formatTeamCompareCell({ mainWeapon: 0 }, { key: 'mainWeapon', numeric: true, weapon: true }), '0（引擎0阶·非完整无武器）')
  assert.equal(formatTeamCompareCell({ practicalDamage: 1234.5 }, { key: 'practicalDamage', numeric: true }), '1,235')
})

test('图表序列：默认 Top 10 队伍、显示全部开关、按当前指标排序与组合数 >1000 警告', async () => {
  const entries = Array.from({ length: 12 }, (_, index) => [`队伍${index + 1}`, teamInput('', index + 1)])
  const candidates = candidatesOf(entries)
  const { rows, summaries } = await buildTeamCompareAsync(candidates, allFixed(), mockRuntime())
  assert.equal(rows.length, 12)
  const top = teamCompareChartSeries(rows, summaries, 'practicalDamage')
  assert.equal(top.length, 10)
  assert.equal(top[0].name, '队伍12')
  assert.equal(teamCompareChartSeries(rows, summaries, 'practicalDamage', { showAll: true }).length, 12)
  assert.equal(teamCompareChartSeries(rows, summaries, 'practicalDamage', { limit: 3 }).length, 3)
  const full = teamCompareChartSeries(rows, summaries, 'practicalDamage', { showAll: true })
  assert.deepEqual(full.map(series => series.variants.length), Array(12).fill(1))
  const many = candidatesOf(Array.from({ length: 4 }, (_, index) => [`大队${index + 1}`, teamInput('', index)]))
  const described = describeTeams(many, hugeConfig(), mockRuntime())
  assert.deepEqual(described.map(team => team.plan.count), [294, 294, 294, 294])
  const preview = buildTeamComparePreview(many, many.map(candidate => candidate.key), hugeConfig(), mockRuntime())
  assert.equal(preview.valid, true)
  assert.equal(preview.teams, 4)
  assert.equal(preview.perTeam, 294)
  assert.equal(preview.total, 1176)
  assert.equal(preview.warning, true)
  assert.equal(buildTeamComparePreview(many, many.slice(0, 3).map(candidate => candidate.key), hugeConfig(), mockRuntime()).warning, false)
  assert.equal(buildTeamComparePreview(many, [], hugeConfig(), mockRuntime()).valid, false)
  const brokenTeam = candidatesOf([['坏队', { ...teamInput(''), badTeam: true }]])
  const broken = buildTeamComparePreview([...many, ...brokenTeam], [...many, ...brokenTeam].map(candidate => candidate.key), hugeConfig(), mockRuntime())
  assert.equal(broken.valid, false)
  assert.match(broken.error, /坏队/)
  const { errors, rows: goodRows } = await buildTeamCompareAsync([...many, ...brokenTeam], allFixed(), mockRuntime())
  assert.equal(errors.length, 1)
  assert.equal(errors[0].teamName, '坏队')
  assert.equal(goodRows.length, 4, '单个无效队伍不影响其他队伍')
})

test('逐队配置状态：重新选择保留配置，复制互不引用，默认恢复只作用于选中队', () => {
  const state = useTeamCompareConfigs()
  state.ensureTeamConfig('A')
  state.configTeamKey.value = 'A'
  state.toggleFixed({ id: 'sub1.chain', type: 'chain', current: 3 })
  const saved = JSON.stringify(state.configsByTeam.value.A)
  state.configTeamKey.value = ''
  state.ensureTeamConfig('A')
  assert.equal(JSON.stringify(state.configsByTeam.value.A), saved, '重新选择不得重置该队配置')
  state.configTeamKey.value = 'A'
  state.ensureTeamConfig('B')
  state.copyCurrentConfig(['A', 'B'])
  assert.deepEqual(state.configsByTeam.value.A, state.configsByTeam.value.B)
  state.toggleFixed({ id: 'main.chain', type: 'chain', current: 0 })
  assert.notDeepEqual(state.configsByTeam.value.A, state.configsByTeam.value.B, '复制后各队仍可独立编辑')
  state.resetAllConfigs(['A'])
  assert.deepEqual(state.configsByTeam.value.A, defaultTeamCompareConfig())
  assert.notDeepEqual(state.configsByTeam.value.B, defaultTeamCompareConfig(), '未选中的 B 队配置保留')
})

test('每队独立配置：不同变体数、预览求和、实际输入与旧单套 config 兼容', async () => {
  const input = teamInput('')
  const candidates = [candidatesOf([['A', input]])[0], candidatesOf([['B', input]])[0]]
  const configsByTeam = { 'plan:A': config(), 'plan:B': allFixed() }
  assert.deepEqual(teamConfigForTeam({ configsByTeam }, 'plan:A'), config())
  assert.deepEqual(teamConfigForTeam(config(), '任意旧调用'), config())
  const preview = buildTeamComparePreview(candidates, candidates.map(item => item.key), { configsByTeam }, mockRuntime())
  assert.equal(preview.valid, true)
  assert.deepEqual(preview.teamCounts.map(item => item.variantCount), [24, 1])
  assert.equal(preview.total, 25)
  assert.equal(preview.total, preview.teamCounts.reduce((sum, item) => sum + item.variantCount, 0))
  const captured = []
  const { rows, summaries } = await buildTeamCompareAsync(candidates, { configsByTeam }, mockRuntime(captured))
  assert.equal(rows.length, 25)
  assert.deepEqual(summaries.map(item => item.variantCount), [24, 1])
  assert.equal(captured.filter(item => item.loadout.c.chain === 4).length, 26, 'A 队基准 + 24 变体，以及 B 队基准均使用 c=4')
  assert.equal(captured.filter(item => item.loadout.c.chain === 0).length, 1, 'B 队唯一全固定变体使用自己的 c=0 配置')
})

test('逐队缓存隔离：同输入不同队配置不串缓存，换回原配置可复用', async () => {
  const input = teamInput('')
  const candidates = [candidatesOf([['A', input]])[0], candidatesOf([['B', input]])[0]]
  const captured = []
  const runtime = mockRuntime(captured)
  const cache = new Map()
  const configsByTeam = { 'plan:A': config(), 'plan:B': allFixed() }
  const first = await buildTeamCompareAsync(candidates, { configsByTeam }, { ...runtime, cache })
  assert.equal(captured.length, 27, '两队同输入但配置不同：25 + 1 个变体 + 2 次基准，不能误命中')
  const keyA = teamCompareCacheKey(input, { configsByTeam }, 'plan:A')
  const keyB = teamCompareCacheKey(input, { configsByTeam }, 'plan:B')
  assert.notEqual(keyA, keyB)
  const calls = captured.length
  const second = await buildTeamCompareAsync(candidates, { configsByTeam }, { ...runtime, cache })
  assert.equal(captured.length, calls)
  assert.deepEqual(second.rows, first.rows)
  await buildTeamCompareAsync(candidates, { configsByTeam: { ...configsByTeam, 'plan:B': config() } }, { ...runtime, cache })
  assert.equal(captured.length, calls, 'B 队换成 A 队配置后，应命中 A 队已有同输入缓存')
})

test('图表序列勾选：隐藏不渲染 polyline/points 但保留图例，全选/清空与 visibleSeriesKeys', async t => {
  const server = await componentServer(t)
  const { default: Chart } = await server.ssrLoadModule('/src/analysis/TeamMatrixChart.vue.test-client.js')
  const series = ['A', 'B', 'C'].map(key => ({ key, name: key, variants: [{ key: `${key}#1`, practicalDamage: 100, values: {} }] }))
  const render = hiddenSeriesKeys => renderToString(createSSRApp(Chart, { series, hiddenSeriesKeys }))
  const html = await render(['B'])
  assert.equal((html.match(/data-series-toggle=/g) ?? []).length, 3, '隐藏序列仍保留图例 checkbox')
  assert.equal((html.match(/<polyline/g) ?? []).length, 2)
  assert.equal((html.match(/data-series="A"/g) ?? []).length, 1)
  assert.equal((html.match(/data-series="B"/g) ?? []).length, 0, '隐藏序列不得渲染折线或点')
  assert.equal((html.match(/data-series="C"/g) ?? []).length, 1)
  assert.match(html, />全选</)
  assert.match(html, />清空</)
  assert.equal((await render([]).then(value => (value.match(/<polyline/g) ?? []).length)), 3)
  assert.equal((await render(['A', 'B', 'C']).then(value => (value.match(/<polyline/g) ?? []).length)), 0)
  const visible = await renderToString(createSSRApp(Chart, { series, visibleSeriesKeys: ['C'] }))
  assert.equal((visible.match(/<polyline/g) ?? []).length, 1)
  assert.match(visible, /data-series="C"/)
  assert.doesNotMatch(visible, /data-series="A"/)
  const chartSource = readFileSync(new URL('../src/analysis/TeamMatrixChart.vue', import.meta.url), 'utf8')
  assert.match(chartSource, /v-for="series in visibleSeriesItems"/)
  assert.match(chartSource, /@change="emit\('toggle-series', series.key\)"/)
})

test('手机卡片/汇总表/选择面板契约与顶部入口', async t => {
  const server = await componentServer(t)
  const rows = (await buildTeamCompareAsync([...candidatesOf([['A', teamInput('')]])], config(), mockRuntime())).rows
  const ranked = rankTeamCompare(rows, 'practicalDamage')
  const { default: Detail } = await server.ssrLoadModule('/src/analysis/TeamCompareDetail.vue')
  const html = await renderToString(createSSRApp(Detail, { rows: ranked, metric: 'practicalDamage' }))
  assert.equal((html.match(/data-team-compare-row=/g) ?? []).length, 24)
  assert.equal((html.match(/data-team-compare-card=/g) ?? []).length, 24)
  assert.match(html, /主C \d+链\/\d+阶 · 1号副C \d+链\/\d+阶 · 2号副C \d+链\/\d+阶/)
  assert.match(html, /导出当前表格 CSV/)
  assert.match(html, /队伍筛选/)
  assert.match(html, /角色筛选/)
  const css = readFileSync(new URL('../src/analysis/teamCompare.css', import.meta.url), 'utf8')
  assert.match(css, /@media \(max-width: 720px\) \{[\s\S]*?\.team-compare-table-wrap \{ display: none; \}/)
  assert.match(css, /@media \(max-width: 720px\) \{[\s\S]*?\.team-compare-cards \{ display: grid; \}/)
  assert.match(css, /\.team-compare-summary-scroll, \.team-compare-table-wrap \{[^}]*overflow: auto/)
  assert.match(css, /@media \(max-width: 720px\) \{[\s\S]*?\.team-compare-summary-scroll \{ overflow-x: auto; \}/)
  const { default: Summary } = await server.ssrLoadModule('/src/analysis/TeamCompareSummary.vue')
  const summaryHtml = await renderToString(createSSRApp(Summary, { summaries: [{ teamKey: 'plan:A', teamName: 'A', sourceLabel: '自建',
    currentPracticalDamage: 100, bestPracticalDamage: 200, bestLoopDamage: 90, bestIdealDamage: 260, improvement: 100,
    best: { practicalDamage: { variantIndex: 3, config: '主C 1链/1阶' }, loopDamage: { variantIndex: 2, config: '' }, idealDamage: { variantIndex: 4, config: '' } } }] }))
  assert.equal((summaryHtml.match(/data-team-compare-summary=/g) ?? []).length, 1)
  assert.match(summaryHtml, /最高实战总伤/)
  assert.match(summaryHtml, /\+100/)
  const chartSource = readFileSync(new URL('../src/analysis/TeamMatrixChart.vue', import.meta.url), 'utf8')
  assert.match(chartSource, /<div class="chart-legend-bar" role="list" aria-label="图例">/)
  assert.match(chartSource, /\.chart-legend-bar \{[^}]*overflow-x: auto/)
  assert.match(chartSource, /\.chart-legend-item \{[^}]*flex: 0 0 auto/)
  assert.match(chartSource, /\.chart-legend-bar \{[^}]*overflow-x: auto/)
  const app = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8')
  const dashboard = readFileSync(new URL('../src/analysis/AxisDashboard.vue', import.meta.url), 'utf8')
  assert.match(dashboard, /<TeamCompareView[^>]*:catalog="catalog"[^>]*:workspace="workspace"[^>]*:team="team"[^>]*:resource-rules="resourceRules"[^>]*:select-timing-summary="selectTimingSummary"/s)
  assert.match(dashboard, /<TeamMatrixView[^>]*:snapshot="snapshot"/, '养成对比入口并存')
  assert.doesNotMatch(app, /<TeamCompareView\s/, '多轴对比入口已迁入输出轴分析')
  assert.equal(teamComparePointSelector('plan:A#3'), '.team-compare .team-matrix-chart [data-key="plan:A#3"]')
  assert.equal(teamCompareRowSelector('plan:A#3'), '.team-compare-table [data-team-compare-row="plan:A#3"]')
  assert.equal(teamCompareRowSelector('plan:A#3', true), '.team-compare-cards [data-team-compare-card="plan:A#3"]')
  const view = readFileSync(new URL('../src/analysis/TeamCompareView.vue', import.meta.url), 'utf8')
  for (const text of ['多轴对比', 'TeamComparePicker', 'TeamMatrixConfig', '开始计算', '取消', '显示全部队伍', 'TeamCompareSummary', 'TeamCompareDetail', 'preview.warning', 'run.signal.aborted || controller !== run', 'watch(configsByTeam']) assert.ok(view.includes(text), text)
})

test('面板客户端挂载：默认只选当前草稿、逐队配置预览、开始/取消与配置变化清理', async t => {
  const server = await componentServer(t)
  const { default: TeamCompareView } = await server.ssrLoadModule('/src/analysis/TeamCompareView.vue.test-client.js')
  const workspace = { plans: ref([{ name: '自建A', input: teamInput('') }]) }
  const team = { current: ref({ input: teamInput('B') }) }
  const catalog = { presets: [], characters: teamMembers.map(member => ({ key: member.key, name: member.name })) }
  const captured = []
  const find = mountComponent(t, TeamCompareView, { catalog, workspace, team, runtime: mockRuntime(captured) })
  const dataRowCount = () => {
    const body = find(node => node.tag === 'tbody' && node.children.some(child => child.props['data-team-compare-row']))
    return body?.children.filter(child => child.props['data-team-compare-row']).length ?? 0
  }
  const statusText = () => find(node => node.props.class === 'team-compare-preview' && textOf(node).includes('合计'))
  const clickButton = async text => {
    const button = find(node => node.tag === 'button' && textOf(node).trim() === text)
    assert.ok(button, `找不到按钮：${text}`)
    button.props.onClick()
    await nextTick()
  }
  const open = find(node => node.tag === 'button' && node.props['aria-haspopup'] === 'dialog')
  assert.ok(open, '找不到多轴对比入口')
  open.props.onClick()
  await nextTick()
  assert.match(textOf(statusText()), /已选 1 队；合计 49 个变体/, '默认只选当前草稿（4 定量 ⇒ 49 变体）')
  assert.match(textOf(find(node => node.props.class === 'team-compare-picker')), /每支队伍独立配置/)
  const findIn = (node, predicate) => {
    if (predicate(node)) return node
    for (const child of node.children) {
      const hit = findIn(child, predicate)
      if (hit) return hit
    }
  }
  const planItem = find(node => node.props['data-team-compare-candidate'] === 'plan:自建A')
  assert.ok(planItem, '自建方案应出现在候选列表里')
  const planCheckbox = findIn(planItem, node => node.tag === 'input' && node.props.type === 'checkbox')
  assert.equal(Boolean(planCheckbox.props.checked), false, '默认不选预设/方案，只选当前草稿')
  planCheckbox.props.onChange()
  await nextTick()
  assert.match(textOf(statusText()), /已选 2 队；合计 98 个变体/)
  assert.match(textOf(find(node => node.props['data-config-status'] === 'plan:自建A')), /49 个变体 · 独立配置/)
  await clickButton('开始计算')
  assert.ok(captured.length >= 1, '开始计算后应已进入生产 simulate')
  await clickButton('取消')
  const afterCancel = captured.length
  await new Promise(resolve => setTimeout(resolve, 80))
  await nextTick()
  assert.equal(captured.length, afterCancel, '取消必须真正 abort（不是只清状态），simulate 不得继续')
  assert.equal(dataRowCount(), 0, '取消后不得回填半成品')
  await clickButton('开始计算')
  const started = Date.now()
  while (dataRowCount() !== 98) {
    assert.ok(Date.now() - started < 8000, `等待明细行超时，当前 ${dataRowCount()}`)
    await new Promise(resolve => setTimeout(resolve, 10))
    await nextTick()
  }
  for (const label of ['1号副C · 共鸣链', '2号副C · 共鸣链']) {
    let configRow = find(node => node.props['aria-label'] === `${label}定量值` || node.props['aria-label'] === `${label}变化链值`)
    assert.ok(configRow, `应能定位当前队 ${label}`)
    while (configRow && configRow.tag !== 'tr') configRow = configRow.parent
    assert.ok(configRow, '定量值应属于配置行')
    configRow.children[1].children[0].children[0].props.onChange()
    await nextTick()
  }
  assert.match(textOf(statusText()), /已选 2 队；合计 50 个变体/, '只改当前队：49 + 1')
  await clickButton('复制当前配置到所有选中队伍')
  await nextTick()
  assert.match(textOf(statusText()), /已选 2 队；合计 2 个变体/)
  assert.match(textOf(find(node => node.props.class === 'team-compare-picker')), /1 个变体 · 独立配置/)
  await clickButton('恢复所有默认配置')
  await nextTick()
  await nextTick()
  assert.equal(dataRowCount(), 0, '配置变化后旧结果必须清除')

  await clickButton('开始计算')
  const restarted = Date.now()
  while (dataRowCount() !== 98) {
    assert.ok(Date.now() - restarted < 8000, '恢复默认后重新计算超时')
    await new Promise(resolve => setTimeout(resolve, 10))
    await nextTick()
  }
  const beforeHide = captured.length
  const chart = find(node => node.tag === 'svg' && node.props.class === 'team-matrix-chart')
  assert.ok(chart, '计算后应渲染图表')
  const firstLegend = find(node => node.tag === 'label' && node.props.class === 'chart-legend-item')
  const seriesKey = firstLegend.children.find(child => child.tag === 'input').props['data-series-toggle']
  firstLegend.children.find(child => child.tag === 'input').props.onChange()
  await nextTick()
  assert.equal(dataRowCount(), 98, '图例勾选不得影响明细表')
  assert.equal(find(node => node.tag === 'svg' && node.props.class === 'team-matrix-chart').children.some(node => node.tag === 'g' && node.props['data-series'] === seriesKey), false)
  assert.equal(captured.length, beforeHide, '勾选只影响图表，不触发重算')
  const clickChartButton = async text => {
    const actions = find(node => node.props.class === 'chart-legend-actions')
    const button = actions.children.find(node => node.tag === 'button' && textOf(node).trim() === text)
    assert.ok(button, `找不到图例按钮：${text}`)
    button.props.onClick()
    await nextTick()
  }
  await clickChartButton('清空')
  assert.equal(find(node => node.tag === 'svg' && node.props.class === 'team-matrix-chart').children.filter(node => node.tag === 'g' && node.props['data-series']).length, 0)
  assert.equal(dataRowCount(), 98)
  await clickChartButton('全选')
  await nextTick()
  assert.equal(find(node => node.tag === 'svg' && node.props.class === 'team-matrix-chart').children.filter(node => node.tag === 'g' && node.props['data-series']).length, 2)
})