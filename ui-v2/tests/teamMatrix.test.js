import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSSRApp, nextTick, reactive } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { buildTeamMatrix, buildTeamMatrixAsync } from '../src/analysis/teamMatrix.js'
import { getDefaultTeamMatrixConfig, getTeamMatrixAttributes, getTeamMatrixPlan } from '../src/analysis/teamMatrixConfig.js'
import { getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { selectTimingSummary } from '../src/rotation/axisTiming.js'
import { filterTeamMatrix, formatMatrixCell, matrixPointSelector, matrixRowSelector, rankTeamMatrix, sortTeamMatrix, teamMatrixCsv } from '../src/analysis/teamMatrixView.js'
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
const configFour = () => ({ fixed: { 'main.chain': 2, 'main.weapon': 5, 'sub1.chain': 3, 'sub1.weapon': 1 }, chainValues: {} })
const configCustom = () => ({
  fixed: { 'main.weapon': 0, 'sub1.weapon': 0, 'sub2.chain': 4 },
  chainValues: { 'main.chain': [0, 1, 2], 'sub1.chain': [1, 3, 5, 6] },
})
function mockRuntime(captured = []) {
  return {
    getTeamViewFn: input => { assert.deepEqual(input.team, fixture().team); return members },
    simulateAxisFn: input => {
      captured.push(input)
      const cfg = key => input.loadout?.[key] ?? Object.entries(input.loadout ?? {}).find(([name]) => name === members.find(member => member.key === key)?.name)?.[1] ?? {}
      const a = cfg('a'), b = cfg('b'), c = cfg('c')
      const total = a.chain * 10 + b.chain * 20 + c.chain * 30 + a.weapon + b.weapon + c.weapon
      return { total, duration: 20 }
    },
    selectTimingSummaryFn: result => ({ practicalDamage: result.total, overtimeDamage: 0,
      loopDamage: result.total / 2, totalDamage: result.total,
      practicalDps: result.total / 10, loopDps: result.total / 10, idealDps: result.total / 20 }),
  }
}
const metricKeys = ['practicalDamage', 'loopDamage', 'idealDamage', 'practicalDps', 'loopDps', 'idealDps']
const textOf = node => node.tag === '#text' ? node.text : (node.text || node.children.map(textOf).join(''))
const waitFor = async (predicate, timeout = 5000) => {
  const started = Date.now()
  while (!predicate()) {
    if (Date.now() - started > timeout) throw new Error('等待组件状态超时')
    await new Promise(resolve => setTimeout(resolve, 10))
    await nextTick()
  }
}

test('默认 4 定量生成 14 条，只变化 2号副C 的链与阶', () => {
  const input = fixture()
  const before = JSON.stringify(input)
  const captured = []
  const rows = buildTeamMatrix(input, configFour(), mockRuntime(captured))
  assert.equal(rows.length, 14)
  assert.equal(captured.length, 15)
  assert.deepEqual(rows.map(row => `${row.sub2Chain}:${row.sub2Weapon}`), Array.from({ length: 7 }, (_, chain) => [`${chain}:1`, `${chain}:5`]).flat())
  for (const [index, row] of rows.entries()) {
    const variant = captured[index + 1]
    assert.deepEqual(variant.loadout.a, input.loadout.a)
    assert.deepEqual(variant.loadout.b, input.loadout.b)
    assert.equal(variant.loadout.c.chain, row.sub2Chain)
    assert.equal(variant.loadout.c.weapon, row.sub2Weapon)
    assert.equal(row.baselineDelta, row.practicalDamage - 211)
  }
  assert.equal(JSON.stringify(input), before)
})

test('3 定量＋自定义链值按笛卡尔积生成 24 条并覆盖 0 阶', () => {
  const captured = []
  const plan = getTeamMatrixPlan(fixture(), configCustom(), mockRuntime().getTeamViewFn)
  assert.equal(plan.count, 24)
  assert.equal(plan.fixedCount, 3)
  assert.equal(plan.customChain, true)
  const rows = buildTeamMatrix(fixture(), configCustom(), mockRuntime(captured))
  assert.equal(rows.length, 24)
  assert.deepEqual([...new Set(rows.map(row => row.mainChain))], [0, 1, 2])
  assert.deepEqual([...new Set(rows.map(row => row.sub1Chain))], [1, 3, 5, 6])
  assert.deepEqual([...new Set(rows.map(row => row.sub2Weapon))], [1, 5])
  assert.ok(rows.every(row => row.mainWeapon === 0 && row.sub1Weapon === 0 && row.sub2Chain === 4))
  assert.equal(captured.length, 25)
})

test('定量数量、链子集与固定武器范围校验，6 定量只生成 1 条', () => {
  assert.throws(() => getTeamMatrixPlan(fixture(), { fixed: { 'main.chain': 0, 'main.weapon': 1, 'sub1.chain': 2 } }, mockRuntime().getTeamViewFn), /至少一个变化链数/)
  assert.throws(() => getTeamMatrixPlan(fixture(), { fixed: { 'main.chain': 0, 'main.weapon': 1 } }, mockRuntime().getTeamViewFn), /3–6/)
  assert.throws(() => getTeamMatrixPlan(fixture(), { fixed: { 'main.weapon': 6, 'sub1.chain': 0, 'sub2.chain': 0 } }, mockRuntime().getTeamViewFn), /定量值无效/)
  assert.throws(() => getTeamMatrixPlan(fixture(), { fixed: { 'main.weapon': 0, 'sub1.weapon': 0, 'sub2.chain': 0 }, chainValues: { 'main.chain': [] } }, mockRuntime().getTeamViewFn), /至少选择/)
  const allFixed = { fixed: { 'main.chain': 0, 'main.weapon': 0, 'sub1.chain': 6, 'sub1.weapon': 5, 'sub2.chain': 3, 'sub2.weapon': 0 }, chainValues: {} }
  const plan = getTeamMatrixPlan(fixture(), allFixed, mockRuntime().getTeamViewFn)
  assert.equal(plan.count, 1)
  const rows = buildTeamMatrix(fixture(), allFixed, mockRuntime())
  assert.equal(rows.length, 1)
  assert.equal(rows[0].mainWeapon, 0)
  assert.equal(rows[0].sub2Weapon, 0)
})

test('主角色写 cardChain、队友写 mateChains，并同步 loadout 防覆盖', () => {
  const captured = []
  const rows = buildTeamMatrix(fixture(), configCustom(), mockRuntime(captured))
  const variant = captured[1]
  assert.equal(variant.cardChain.value, variant.loadout.a.chain)
  assert.equal(variant.mateChains.b, variant.loadout.b.chain)
  assert.equal(variant.mateChains.c, variant.loadout.c.chain)
  assert.equal(variant.loadout.a.set, 'keep-a')
  assert.equal(variant.loadout.a.weapon, 0)
  assert.equal(variant.loadout.b.weapon, 0)
  assert.ok(rows.every(row => row.memberKeys.length >= 1 && row.memberKeys.length <= 3))
  const conflict = fixture()
  conflict.cardChain.value = 6
  conflict.loadout.a.chain = 1
  conflict.mateChains.b = 6
  conflict.loadout.b.chain = 2
  const attributes = getTeamMatrixAttributes(conflict, mockRuntime().getTeamViewFn)
  assert.equal(attributes.find(attr => attr.id === 'main.chain').current, 1)
  assert.equal(attributes.find(attr => attr.id === 'sub1.chain').current, 2)
})

test('中文别名 loadout 的当前 0 阶不被误读，变体写入会移除别名覆盖', () => {
  const input = fixture()
  delete input.loadout.a
  input.loadout.甲 = { chain: 1, weapon: 0 }
  const runtime = mockRuntime()
  const attributes = getTeamMatrixAttributes(input, runtime.getTeamViewFn)
  assert.equal(attributes.find(attr => attr.id === 'main.chain').current, 1)
  assert.equal(attributes.find(attr => attr.id === 'main.weapon').current, 0)
  const captured = []
  const config = getDefaultTeamMatrixConfig(input, runtime.getTeamViewFn)
  assert.equal(config.fixed['main.weapon'], 0)
  const rows = buildTeamMatrix(input, config, mockRuntime(captured))
  assert.ok(rows.every(row => row.mainWeapon === 0))
  assert.ok(captured.slice(1).every(variant => !Object.hasOwn(variant.loadout, '甲') && variant.loadout.a.weapon === 0))
})

test('生产引擎 0 阶移除副词条但仍保留白值/1阶谐振，视图显示 1 阶', () => {
  const input = getPresetInput('plan_jin')
  const withWeapon = weapon => simulateAxis({ ...input, loadout: { ...(input.loadout ?? {}), jin: { ...((input.loadout ?? {}).jin ?? {}), weapon } } })
  const zero = withWeapon(0)
  const one = withWeapon(1)
  assert.ok(zero.total < one.total, '0 阶会因移除武器副词条而降低伤害')
  assert.ok(zero.buffs.some(buff => buff.id === 'wp:jin:top:elem:ALL'), '0 阶仍存在 1 阶武器谐振 Buff')
  assert.ok(one.buffs.some(buff => buff.id === 'wp:jin:top:elem:ALL'))
  const engine = readFileSync(new URL('../../鸣潮伤害模拟器.html', import.meta.url), 'utf8')
  assert.match(engine, /return \(c\.atk \|\| 0\) \+ \(w\.white \|\| 0\)/, '白值仍无条件加入武器白值')
  assert.match(engine, /const reso = wp\.reso\[cfg\.weapon \|\| 1\]/, '0 阶谐振回落到 1 阶')
  const view = getTeamView({ ...input, loadout: { ...(input.loadout ?? {}), jin: { ...((input.loadout ?? {}).jin ?? {}), weapon: 0 } } })
  assert.equal(view.find(member => member.key === 'jin').weapon, 1, '视图显示钳制需在界面提示')
})

test('真实生产件生成有限指标，baselineDelta 算术正确且无时间轴安全回退', () => {
  const input = getPresetInput('plan_jin')
  const config = getDefaultTeamMatrixConfig(input)
  const baseline = selectTimingSummary(simulateAxis(input), input).practicalDamage
  const rows = buildTeamMatrix(input, config)
  assert.equal(rows.length, 14)
  for (const row of rows) {
    for (const key of metricKeys) assert.ok(Number.isFinite(row[key]), `${row.key}.${key}`)
    assert.equal(row.baselineDelta, row.practicalDamage - baseline)
    assert.equal(row.idealDamage, row.practicalDamage + row.overtimeDamage)
    assert.equal(row.loopDamage, 0)
    assert.equal(row.loopDps, 0)
  }
  assert.equal(rows[0].baselineDelta, 0)
})

test('异步模型每 2 条让出主线程并报告最终进度', async () => {
  const progress = []
  const rows = await buildTeamMatrixAsync(fixture(), configCustom(), { ...mockRuntime(), onProgress: value => progress.push(value) })
  assert.equal(rows.length, 24)
  assert.equal(progress.length, 12)
  assert.deepEqual(progress.map(value => value.completed), Array.from({ length: 12 }, (_, index) => (index + 1) * 2))
  assert.deepEqual(progress.at(-1), { completed: 24, total: 24, current: '甲、乙' })
})

test('异步模型入口与最终让出后都尊重取消信号', async () => {
  const preaborted = new AbortController()
  preaborted.abort()
  let calls = 0
  const runtime = mockRuntime()
  const original = runtime.simulateAxisFn
  runtime.simulateAxisFn = input => { calls++; return original(input) }
  await assert.rejects(buildTeamMatrixAsync(fixture(), configCustom(), { ...runtime, signal: preaborted.signal }), error => error.name === 'AbortError')
  assert.equal(calls, 0)
  const finalAbort = new AbortController()
  await assert.rejects(buildTeamMatrixAsync(fixture(), configCustom(), { ...mockRuntime(), signal: finalAbort.signal,
    onProgress: value => { if (value.completed === 24) finalAbort.abort() } }), error => error.name === 'AbortError')
})

test('排行、筛选、排序与 CSV 表头/行数/0 阶契约', () => {
  const rows = rankTeamMatrix(buildTeamMatrix(fixture(), configCustom(), mockRuntime()), 'practicalDamage')
  assert.equal(rows.find(row => row.rank === 1).practicalDamage, Math.max(...rows.map(row => row.practicalDamage)))
  assert.equal(filterTeamMatrix(rows, 'b').length, rows.filter(row => row.memberKeys.includes('b')).length)
  assert.deepEqual(sortTeamMatrix(rows, 'mainChain', 'desc').slice(0, 8).map(row => row.mainChain), Array(8).fill(2))
  const csv = teamMatrixCsv(sortTeamMatrix(rows))
  const lines = csv.trimEnd().split('\r\n')
  assert.equal(lines.length, 25)
  for (const label of ['主C链数', '主C武器阶', '1号副C链数', '2号副C武器阶', '实战总伤', '理想 DPS', '相对基准']) assert.ok(lines[0].includes(label), label)
  assert.equal(lines[0].split(',').length, 16)
  assert.equal(lines[1].split(',').length, 16)
  assert.ok(lines.slice(1).every(line => line.split(',')[3] === '0' && line.split(',')[5] === '0'))
  assert.equal(formatMatrixCell({ mainWeapon: 0 }, { key: 'mainWeapon', numeric: true }), '0（引擎0阶·非完整无武器）')
  assert.equal(formatMatrixCell({ practicalDamage: 1234.5 }, { key: 'practicalDamage', numeric: true }), '1,235')
})

test('SVG 图表渲染任意点数、0 阶提示与多序列，点击发出 select', async t => {
  const server = await componentServer(t)
  const { default: TeamMatrixChart } = await server.ssrLoadModule('/src/analysis/TeamMatrixChart.vue')
  const variants = buildTeamMatrix(fixture(), configCustom(), mockRuntime())
  const html = await renderToString(createSSRApp(TeamMatrixChart, { variants, metric: 'practicalDamage', metricLabel: '实战总伤' }))
  assert.equal((html.match(/<circle\b/g) ?? []).length, 24)
  assert.doesNotMatch(html, /data-member-group=/)
  assert.match(html, /非完整无武器/)
  assert.match(html, /width="1120"/)
  assert.match(html, /height="380"/)
  const chartSource = readFileSync(new URL('../src/analysis/TeamMatrixChart.vue', import.meta.url), 'utf8')
  assert.match(chartSource, /circle:focus-visible[^\n]*stroke-width: 5[^\n]*drop-shadow/)
  const multi = await renderToString(createSSRApp(TeamMatrixChart, { variants,
    series: [{ key: 'short', name: '短序列', variants: variants.slice(0, 2) }, { key: 'full', name: '全量', variants }] }))
  assert.equal((multi.match(/<circle\b/g) ?? []).length, 26)
  assert.match(multi, /全量/)
  assert.match(multi, /短序列/)
  assert.match(multi, /data-series="full"[\s\S]*?cx="1096"/)
  const maxConfig = { fixed: { 'main.weapon': 1, 'sub1.weapon': 5, 'sub2.weapon': 1 },
    chainValues: { 'main.chain': [0, 1, 2, 3, 4, 5], 'sub1.chain': [0, 1, 2, 3, 4, 5, 6], 'sub2.chain': [0, 1, 2, 3, 4, 5, 6] } }
  const maxRows = buildTeamMatrix(fixture(), maxConfig, mockRuntime())
  assert.equal(maxRows.length, 294)
  const dense = await renderToString(createSSRApp(TeamMatrixChart, { variants: maxRows, metric: 'practicalDamage', metricLabel: '实战总伤' }))
  assert.equal((dense.match(/<circle\b/g) ?? []).length, 294)
  assert.match(dense, /width="3616"/)
  const xs = [...dense.matchAll(/<circle[^>]*cx="([\d.]+)"/g)].map(match => Number(match[1]))
  assert.equal(xs[1] - xs[0], 12, '高密度模式保持 12px 点距')
  const { default: ClientChart } = await server.ssrLoadModule('/src/analysis/TeamMatrixChart.vue.test-client.js')
  const selected = []
  const find = mountComponent(t, ClientChart, { variants, onSelect: point => selected.push(point) })
  find(node => node.tag === 'circle').props.onClick()
  assert.equal(selected.length, 1)
  assert.equal(selected[0].key, variants[0].key)
})

test('配置组件显示 6 属性、固定/变化与 0 阶含义', async t => {
  const server = await componentServer(t)
  const { default: TeamMatrixConfig } = await server.ssrLoadModule('/src/analysis/TeamMatrixConfig.vue')
  const attributes = getTeamMatrixAttributes(fixture(), mockRuntime().getTeamViewFn)
  const html = await renderToString(createSSRApp(TeamMatrixConfig, { attributes, fixed: configCustom().fixed, chainValues: configCustom().chainValues }))
  assert.equal((html.match(/<tr/g) ?? []).length, 7)
  assert.match(html, /非完整无武器/)
  assert.match(html, /恢复默认/)
  assert.match(html, /自定义链值子集/)
  const { default: ClientConfig } = await server.ssrLoadModule('/src/analysis/TeamMatrixConfig.vue.test-client.js')
  const events = []
  const find = mountComponent(t, ClientConfig, {
    attributes, fixed: configCustom().fixed, chainValues: configCustom().chainValues, disabled: true,
    onToggleFixed: attr => events.push(['fixed', attr.id]),
    onSetFixed: (id, value) => events.push(['value', id, value]),
    onToggleChain: (attr, value) => events.push(['chain', attr.id, value]),
    onReset: () => events.push(['reset']),
  })
  const checkbox = find(node => node.tag === 'input' && node.props.type === 'checkbox')
  const select = find(node => node.tag === 'select')
  const chainButton = find(node => node.tag === 'button' && node.props['aria-pressed'] !== undefined)
  const reset = find(node => node.tag === 'button' && textOf(node).trim() === '恢复默认')
  assert.equal(checkbox.props.disabled, true)
  assert.equal(select.props.disabled, true)
  assert.equal(chainButton.props.disabled, true)
  assert.equal(reset.props.disabled, true)
  checkbox.props.onChange()
  select.props.onChange({ target: { value: '0' } })
  chainButton.props.onClick()
  reset.props.onClick()
  assert.deepEqual(events, [['fixed', 'main.chain'], ['value', 'main.weapon', 0], ['chain', 'main.chain', 0], ['reset']])
})

test('面板客户端挂载：取消阻止回填，配置变化与输入切换清理旧结果', async t => {
  const server = await componentServer(t)
  const { default: TeamMatrixView } = await server.ssrLoadModule('/src/analysis/TeamMatrixView.vue.test-client.js')
  const snapshot = reactive({ input: getPresetInput('plan_jin') })
  const find = mountComponent(t, TeamMatrixView, { snapshot })
  const dataRowCount = () => {
    const body = find(node => node.tag === 'tbody' && node.children.some(child => child.props['data-team-matrix-row']))
    return body?.children.filter(child => child.props['data-team-matrix-row']).length ?? 0
  }
  const clickButton = async text => {
    const button = find(node => node.tag === 'button' && textOf(node).trim() === text)
    assert.ok(button, `找不到按钮：${text}`)
    button.props.onClick()
    await nextTick()
  }
  const open = find(node => node.tag === 'button' && node.props['aria-haspopup'] === 'dialog')
  assert.ok(open, '找不到养成对比入口')
  open.props.onClick()
  await nextTick()
  await clickButton('开始计算')
  await clickButton('取消')
  await new Promise(resolve => setTimeout(resolve, 80))
  await nextTick()
  assert.equal(dataRowCount(), 0, '取消后旧任务不得回填')
  await clickButton('开始计算')
  await waitFor(() => dataRowCount() === 14)
  const checkbox = find(node => node.tag === 'input' && node.props.type === 'checkbox')
  checkbox.props.onChange()
  await nextTick()
  assert.equal(dataRowCount(), 0, '配置变化后旧结果必须清除')
  await clickButton('恢复默认')
  await clickButton('开始计算')
  await waitFor(() => dataRowCount() === 14)
  snapshot.input = { ...snapshot.input, rows: [] }
  await nextTick()
  assert.equal(dataRowCount(), 0, '输入切换后旧结果必须清除')
})

test('分析页入口与面板控件/手机卡片契约', () => {
  const app = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8')
  const dashboard = readFileSync(new URL('../src/analysis/AxisDashboard.vue', import.meta.url), 'utf8')
  assert.match(dashboard, /<TeamMatrixView[^>]*:snapshot="snapshot"[^>]*\/>/)
  assert.doesNotMatch(app, /<TeamMatrixView\s/, '养成对比入口已迁入输出轴分析')
  const view = readFileSync(new URL('../src/analysis/TeamMatrixView.vue', import.meta.url), 'utf8')
  for (const text of ['养成对比', 'TeamMatrixConfig', '开始计算', '取消', '角色筛选', '导出当前表格 CSV', 'team-matrix-cards', '@select="selectPoint"', 'data-team-matrix-row', 'plan.count']) assert.ok(view.includes(text), text)
  assert.doesNotMatch(view, /card-chain|mate-chains/)
  const css = readFileSync(new URL('../src/analysis/teamMatrix.css', import.meta.url), 'utf8')
  assert.match(css, /\.team-matrix-table \{[^}]*table-layout: auto/)
  assert.match(css, /\.team-matrix-config-scroll[^}]*overflow: auto/)
})

test('输入切换取消旧任务并重置配置，表图定位使用可见目标', () => {
  const view = readFileSync(new URL('../src/analysis/TeamMatrixView.vue', import.meta.url), 'utf8')
  assert.match(view, /watch\(signature,[\s\S]*?cancel\(\)[\s\S]*?resetConfig\(\)/)
  assert.match(view, /watch\(\[fixed, chainValues\],[\s\S]*?cancel\(\)[\s\S]*?variants\.value = \[\]/)
  assert.match(view, /<TeamMatrixConfig[^>]*:disabled="loading"/)
  assert.match(view, /run\.signal\.aborted \|\| controller !== run/)
  assert.match(view, /selectRow\(row\)[\s\S]*?matrixPointSelector\(row\.key\)[\s\S]*?scrollIntoView/)
  assert.match(view, /selectPoint\(point\)[\s\S]*?memberFilter\.value = 'all'[\s\S]*?matrixRowSelector\(point\.key, mobile\)/)
  assert.equal(matrixPointSelector('a:c0:w0'), '.team-matrix-chart [data-key="a:c0:w0"]')
  assert.equal(matrixRowSelector('a:c0:w0'), '.team-matrix-table [data-team-matrix-row="a:c0:w0"]')
  assert.equal(matrixRowSelector('a:c0:w0', true), '.team-matrix-cards [data-team-matrix-row="a:c0:w0"]')
})
