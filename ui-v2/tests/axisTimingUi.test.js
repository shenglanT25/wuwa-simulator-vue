import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { parse } from 'postcss'
import { createServer } from 'vite'
import { mountComponent, componentServer } from './helpers/componentHost.js'
import { copyLoopSegment, normalizeAxisTiming, selectTimingSummary, timerDisplay, timerToActual } from '../src/rotation/axisTiming.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { selectDashboardKpis } from '../src/analysis/axisDashboard.js'
import { computeRanking, filterAndSortRanking } from '../src/ranking/axisRanking.js'

const timing = { mode: 'countdown', startupStart: 0, startupEnd: 5, practicalDuration: 120, loopStart: 5, loopEnd: 15, copies: 2, gap: 0.2 }
const result = { total: 150, direct: 120, effect: 30, duration: 20, hits: [{ t: 2, dmg: 40 }, { t: 8, dmg: 80 }], effectDetails: [{ t: 12, dmg: 30 }] }
const summary = selectTimingSummary(result, timing)

async function serverFor(t) {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  return server
}

function memory() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}

test('计时适配覆盖默认 120 秒、倒计时负数与显示值反向转换', () => {
  const normalized = normalizeAxisTiming()
  assert.equal(normalized.practicalDuration, 120)
  assert.equal(timerDisplay(0, normalized), 120)
  assert.equal(timerDisplay(10, normalized), 110)
  assert.equal(timerDisplay(125, normalized), -5)
  assert.equal(timerToActual(110, normalized), 10)
  assert.equal(timerToActual(-5, normalized), 125)
  assert.equal(timerDisplay(12.5, { mode: 'countup' }), 12.5)
  assert.equal(timerToActual(12.5, { mode: 'countup' }), 12.5)
})

test('三窗口摘要区分启动、实战、超时与循环，总伤害不重复相加', () => {
  assert.equal(summary.startupDamage, 40)
  assert.equal(summary.practicalDamage, 150)
  assert.equal(summary.overtimeDamage, 0)
  assert.equal(summary.totalDamage, summary.practicalDamage + summary.overtimeDamage)
  assert.equal(summary.loopDamage, 110)
  assert.equal(summary.outputDamage, 110)
  assert.equal(summary.practicalDps, 1.25)
  assert.equal(summary.loopDps, 11)
  assert.equal(summary.idealDps, 7.5)
  const overtime = selectTimingSummary({ ...result, hits: [...result.hits, { t: 121, dmg: 10 }], total: 160 }, timing)
  assert.equal(overtime.overtimeDamage, 10)
  assert.equal(overtime.totalDamage, 160)
  const noLoop = selectTimingSummary(result, { startupStart: 0, startupEnd: 5 })
  assert.equal(noLoop.loopStart, null)
  assert.equal(noLoop.loopEnd, null)
  assert.equal(noLoop.loopDps, null)
})

test('循环复制保留事件与标记相对间隔，无效或空区间安全回落', () => {
  const rows = [{ t: 5, chr: 'a', skill: 'a01' }, { t: 6, chr: 'a', event: 'fieldEnter' }, { t: 8, chr: 'a', skill: '进战' }, { t: 20, chr: 'a', skill: 'a02' }]
  const copied = copyLoopSegment(rows, timing, 3, 1)
  assert.equal(copied.length, 10)
  assert.deepEqual(copied.filter(row => row.t >= 21 && row.t <= 24).map(row => row.t), [21, 22, 24])
  assert.equal(copied.find(row => row.t === 22).event, 'fieldEnter')
  assert.equal(copied.find(row => row.t === 24).skill, '进战')
  assert.deepEqual(copyLoopSegment(rows, { loopStart: 8, loopEnd: 8 }).map(row => row.t), [5, 6, 8, 20])
  assert.equal(copyLoopSegment(rows, { loopStart: 30, loopEnd: 40 }).length, rows.length)
})

test('AxisTimingBar 渲染全部输入、按钮和四条时间带，并发出应用/复制事件', async t => {
  const server = await serverFor(t)
  const { default: AxisTimingBar } = await server.ssrLoadModule('/src/rotation/AxisTimingBar.vue')
  const html = await renderToString(createSSRApp(AxisTimingBar, { timing, idealEnd: 130 }))
  for (const label of ['启动段起点', '启动段终点', '循环段起点', '循环段终点', '计时方式', '实战窗口（秒）', '循环总份数（含原段）', '循环间隔（秒）']) assert.match(html, new RegExp(label))
  assert.match(html, /复制循环段到末尾/)
  for (const band of ['practical', 'overtime', 'ideal', 'loop']) assert.match(html, new RegExp(`data-band="${band}"`))
  const clientServer = await componentServer(t)
  const { default: ClientAxisTimingBar } = await clientServer.ssrLoadModule('/src/rotation/AxisTimingBar.vue.test-client.js')
  const applied = []
  const copied = []
  const find = mountComponent(t, ClientAxisTimingBar, { timing, idealEnd: 130, rows: [{ t: 5 }, { t: 10 }], onApply: value => applied.push(value), onCopyLoop: value => copied.push(value) })
  const button = find(node => node.tag === 'button' && node.text === '复制循环段到末尾')
  assert.ok(button)
  assert.equal(button.props.disabled, false)
  button.props.onClick()
  assert.equal(applied.length, 0, '循环复制由 store 一次原子提交，不再先发 apply')
  assert.equal(copied.length, 1)
  assert.equal(copied[0].loopStart, 5)
})

test('RotationView 桌面与手机都显示倒计时分秒，编辑转换函数接到行输入', async t => {
  const server = await serverFor(t)
  const { default: RotationView } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const props = {
    rows: [{ key: 'row-1', rowIndex: 0, t: 10, chr: 'fei', skill: 'r1', direct: 0, hitCount: 0 },
      { key: 'row-2', rowIndex: 1, t: 125, chr: 'fei', skill: 'r1', direct: 0, hitCount: 0 }],
    names: new Map(), members: [{ key: 'fei', name: '菲比', skills: [{ id: 'r1', name: '解放伤害', group: '解放分支' }] }],
    result: { rows: [], direct: 0, effect: 0 }, rotation: {}, timing,
    timerDisplay: actual => timerDisplay(actual, timing), timerToActual: display => timerToActual(display, timing),
  }
  let desktop = false
  const previous = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: desktop })
  t.after(() => { if (previous === undefined) delete globalThis.matchMedia; else globalThis.matchMedia = previous })
  for (desktop of [false, true]) {
    const html = await renderToString(createSSRApp(RotationView, props))
    const input = html.match(/<input\b[^>]*aria-label="第 1 步剩余时间（秒）"[^>]*>/)?.[0]
    assert.ok(input, desktop ? '桌面倒计时输入' : '手机倒计时输入')
    assert.match(input, /type="text"/)
    assert.match(input, /inputmode="text"/)
    assert.match(input, /value="1:50.0"/)
    const overtime = html.match(/<input\b[^>]*aria-label="第 2 步剩余时间（秒）"[^>]*>/)?.[0]
    assert.ok(overtime)
    assert.match(overtime, /value="-0:05.0"/)
    assert.match(html, /data-axis-timing/)
  }
})

test('RotationView 未显式给 timing 时按默认倒计时格式化并允许超时负值', async t => {
  const server = await serverFor(t)
  const { default: RotationView } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const previous = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: false })
  t.after(() => { if (previous === undefined) delete globalThis.matchMedia; else globalThis.matchMedia = previous })
  const html = await renderToString(createSSRApp(RotationView, {
    rows: [{ key: 'row-1', rowIndex: 0, t: 125, chr: 'fei', skill: 'r1', direct: 0, hitCount: 0 }],
    names: new Map(), members: [{ key: 'fei', name: '菲比', skills: [{ id: 'r1', name: '解放伤害', group: '解放分支' }] }],
    result: { rows: [], direct: 0, effect: 0 }, rotation: {},
    timerDisplay: actual => timerDisplay(actual), timerToActual: display => timerToActual(display),
  }))
  const input = html.match(/<input\b[^>]*aria-label="第 1 步剩余时间（秒）"[^>]*>/)?.[0]
  assert.ok(input)
  assert.match(input, /inputmode="text"/)
  assert.match(input, /value="-0:05\.0"/)
})

test('AxisTimeInput 文本编辑支持分秒/秒、Enter 提交、Esc 取消与非法回退', async t => {
  const server = await componentServer(t)
  const { default: AxisTimeInput } = await server.ssrLoadModule('/src/rotation/AxisTimeInput.vue.test-client.js')
  const commits = []
  const timing = { mode: 'countdown', startupStart: 10, startupEnd: 20, practicalDuration: 120 }
  const find = mountComponent(t, AxisTimeInput, {
    time: 20, step: 1, displayTime: 110, countdown: true, toActual: value => timerToActual(value, timing),
    onCommit: value => commits.push(value),
  })
  const input = find(node => node.tag === 'input')
  assert.equal(input.props.type, 'text')
  assert.equal(input.props.inputmode, 'text')
  assert.equal(input.props.value, '1:50.0')
  assert.equal(input.props['aria-label'], '第 1 步剩余时间（秒）')
  assert.match(input.props['aria-description'], /2:00.0/)
  const keydown = event => {
    const handlers = Array.isArray(input.props.onKeydown) ? input.props.onKeydown : [input.props.onKeydown]
    for (const handler of handlers) handler?.(event)
  }

  const submitTarget = { value: '2:00.0' }
  let prevented = false
  keydown({ key: 'Enter', isComposing: false, currentTarget: submitTarget, preventDefault() { prevented = true } })
  assert.equal(prevented, true)
  assert.deepEqual(commits, [10])
  assert.equal(submitTarget.value, '1:50.0')

  const secondsTarget = { value: '119.9 秒' }
  input.props.onChange({ currentTarget: secondsTarget })
  assert.equal(commits.length, 2)
  assert.ok(Math.abs(commits[1] - 10.1) < 1e-9)
  assert.equal(secondsTarget.value, '1:50.0')

  const invalidTarget = { value: '-0:-01.2' }
  input.props.onChange({ currentTarget: invalidTarget })
  assert.equal(commits.length, 2, '非法输入不得提交')
  assert.equal(invalidTarget.value, '1:50.0', '非法输入恢复原显示')

  const cancelTarget = { value: '1:20.0' }
  let stopped = false
  keydown({ key: 'Escape', currentTarget: cancelTarget, stopPropagation() { stopped = true }, preventDefault() {} })
  assert.equal(stopped, true)
  assert.equal(cancelTarget.value, '1:50.0')
  assert.equal(commits.length, 2, '取消不得提交')
})

test('AxisTimeInput 正计时显示一位小数秒，并允许 s 后缀', async t => {
  const server = await componentServer(t)
  const { default: AxisTimeInput } = await server.ssrLoadModule('/src/rotation/AxisTimeInput.vue.test-client.js')
  const commits = []
  const find = mountComponent(t, AxisTimeInput, {
    time: 12.34, displayTime: 12.34, countdown: false, toActual: value => timerToActual(value, { mode: 'countup' }),
    onCommit: value => commits.push(value),
  })
  const input = find(node => node.tag === 'input')
  assert.equal(input.props.value, '12.3s')
  assert.equal(input.props.inputmode, 'decimal')
  const unchanged = { value: '12.3s' }
  const handlers = Array.isArray(input.props.onKeydown) ? input.props.onKeydown : [input.props.onKeydown]
  for (const handler of handlers) handler?.({ key: 'Enter', isComposing: false, currentTarget: unchanged, preventDefault() {} })
  assert.deepEqual(commits, [], '仅提交四舍五入后的原显示值不得改写内部 12.34 秒')
  assert.equal(unchanged.value, '12.3s')
  const equivalent = { value: '12.30' }
  input.props.onChange({ currentTarget: equivalent })
  assert.deepEqual(commits, [12.3], '等价但不同写法必须按用户输入提交精确数值')
  assert.equal(equivalent.value, '12.3s')
  const target = { value: '15.6s' }
  input.props.onChange({ currentTarget: target })
  assert.deepEqual(commits, [12.3, 15.6])
  assert.equal(target.value, '12.3s')
  const negative = { value: '-1s' }
  input.props.onChange({ currentTarget: negative })
  assert.deepEqual(commits, [12.3, 15.6], '正计时拒绝负输入')
  assert.equal(negative.value, '12.3s')
})

test('AxisTimeInput 倒计时接受与四舍五入显示等价的秒数写法', async t => {
  const server = await componentServer(t)
  const { default: AxisTimeInput } = await server.ssrLoadModule('/src/rotation/AxisTimeInput.vue.test-client.js')
  const commits = []
  const timing = { mode: 'countdown', practicalDuration: 120 }
  const find = mountComponent(t, AxisTimeInput, {
    time: 10.04, displayTime: 109.96, countdown: true, toActual: value => timerToActual(value, timing),
    onCommit: value => commits.push(value),
  })
  const input = find(node => node.tag === 'input')
  assert.equal(input.props.value, '1:50.0')
  const target = { value: '110' }
  input.props.onChange({ currentTarget: target })
  assert.deepEqual(commits, [10], '秒数写法必须覆盖内部 10.04 的精确值')
  assert.equal(target.value, '1:50.0')
})

test('App 把当前轴 timing 绑进行时间显示/回填（倒计时不再退回默认 120 秒）', () => {
  const source = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8')
  // 绑定必须是带 timing 的包装：timerDisplay/timerToActual 是双参数函数，裸传会退回默认 120 秒窗口。
  assert.match(source, /const displayTime = actualT => timerDisplay\(actualT, axisTiming\.value/)
  assert.match(source, /const actualTime = displayT => timerToActual\(displayT, axisTiming\.value/)
  assert.match(source, /:timer-display="displayTime"/)
  assert.match(source, /:timer-to-actual="actualTime"/)
  assert.doesNotMatch(source, /:timer-display="timerDisplay"/)
  assert.doesNotMatch(source, /:timer-to-actual="timerToActual"/)
  const timing = { mode: 'countdown', practicalDuration: 15, startupStart: 0 }
  assert.equal(timerDisplay(20, timing), -5, '同一份 timing 下超时区必须是负数')
  assert.equal(timerToActual(-5, timing), 20)
})

test('TopSummaryBar 兼容旧 result，并展示三窗口伤害与三 DPS', async t => {
  const server = await serverFor(t)
  const { default: TopSummaryBar } = await server.ssrLoadModule('/src/layout/TopSummaryBar.vue')
  const base = { result: { ...result, hits: [], effectDetails: [], rows: [] }, members: [] }
  const oldHtml = await renderToString(createSSRApp(TopSummaryBar, base))
  assert.match(oldHtml, /总伤害/)
  assert.doesNotMatch(oldHtml, /实战 DPS/)
  const html = await renderToString(createSSRApp(TopSummaryBar, { ...base, timingSummary: summary }))
  for (const label of ['实战窗口伤害', '超时伤害', '启动段伤害', '单轮循环伤害', '实战 DPS', '循环 DPS', '理想 DPS']) assert.match(html, new RegExp(label))
})

test('手机伤害总览默认只展示前三项，展开/收起只切换补充区', async t => {
  const server = await componentServer(t)
  const { default: TopSummaryBar } = await server.ssrLoadModule('/src/layout/TopSummaryBar.vue')
  const props = { result: { ...result, hits: [], effectDetails: [], rows: [] }, members: [], timingSummary: summary }
  const html = await renderToString(createSSRApp(TopSummaryBar, props))
  assert.match(html, /<div id="summary-details"[^>]*class="[^"]*\bcollapsed\b[^"]*"/)
  assert.match(html, /class="summary-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="summary-details"[^>]*>展开更多<\/button>/)

  const { default: ClientSummary } = await server.ssrLoadModule('/src/layout/TopSummaryBar.vue.test-client.js')
  const find = mountComponent(t, ClientSummary, props)
  const primary = find(node => node.props.class === 'summary-values')
  assert.equal(primary.children.filter(child => child.tag === 'div').length, 3, '常驻项恰好为总伤害、平均 DPS、耗时')
  const details = find(node => node.props.class?.split(' ').includes('summary-details'))
  const toggle = find(node => node.props.class === 'summary-toggle')
  assert.equal(toggle.props['aria-expanded'], false)
  assert.ok(details.props.class.split(' ').includes('collapsed'))

  toggle.props.onClick()
  await nextTick()
  assert.equal(toggle.props['aria-expanded'], true)
  assert.equal(details.props.class, 'summary-details')
  assert.equal(toggle.text, '收起')

  toggle.props.onClick()
  await nextTick()
  assert.equal(toggle.props['aria-expanded'], false)
  assert.ok(details.props.class.split(' ').includes('collapsed'))
  assert.equal(toggle.text, '展开更多')
})

test('伤害总览折叠规则仅作用于手机，桌面补充区与入口保持原行为', async t => {
  const server = await serverFor(t)
  await server.ssrLoadModule('/src/layout/TopSummaryBar.vue')
  const source = readFileSync(new URL('../src/layout/TopSummaryBar.vue', import.meta.url), 'utf8')
  const css = parse(source.match(/style scoped>([\s\S]*?)<\/style>/)[1])
  const declarations = []
  css.walkDecls(decl => declarations.push([decl.prop, decl.value, decl.parent.selector, decl.parent.parent.params]))
  const hidden = declarations.filter(([prop, value, selector]) => prop === 'display' && value === 'none' && selector === '.summary-details.collapsed')
  assert.equal(hidden.length, 1, '补充区只有一条折叠规则')
  assert.match(hidden[0][3], /max-width:\s*720px/, '折叠只能发生在手机断点')
  assert.ok(declarations.some(([prop, value, selector, media]) => prop === 'display' && value === 'none'
    && selector === '.summary-toggle' && !media), '桌面隐藏展开入口')
  assert.ok(declarations.some(([prop, value, selector, media]) => prop === 'display' && value === 'block'
    && selector === '.summary-toggle' && media?.includes('max-width: 720px')), '手机显示展开入口')
})

test('独立输出轴分析有六个页签，排行保留旧 DPS 回落及三 DPS 排序', async () => {
  const kpis = selectDashboardKpis(result, [], summary)
  assert.equal(kpis.practicalDps, summary.practicalDps)
  assert.equal(kpis.loopDps, summary.loopDps)
  assert.equal(kpis.idealDps, summary.idealDps)
  assert.equal(selectDashboardKpis(result).practicalDps, undefined)
  const source = readFileSync(new URL('../src/analysis/AxisDashboard.vue', import.meta.url), 'utf8')
  assert.equal((source.match(/id: '(timeline|distribution|hits|buffs|effects|compare)'/g) ?? []).length, 6)
  const rows = [
    { key: 'a', name: 'A', source: 'preset', status: 'ready', dps: 100, practicalDps: 10 },
    { key: 'b', name: 'B', source: 'plan', status: 'ready', dps: 50, practicalDps: 20 },
    { key: 'c', name: 'C', source: 'draft', status: 'ready', dps: 75 },
  ]
  assert.deepEqual(filterAndSortRanking(rows, { sort: 'practicalDps' }).map(row => row.key), ['c', 'b', 'a'])
  assert.deepEqual(filterAndSortRanking(rows, { sort: 'loopDps' }).map(row => row.key), ['a', 'c', 'b'])
})

test('排行计算接入可选摘要选择器，缓存仍包含 timing 输入', async () => {
  const candidate = { key: 'a', name: 'A', source: 'draft', status: 'pending', input: { axisTiming: timing }, error: '' }
  const computed = await computeRanking([candidate], {
    schedule: async () => {}, simulateAxisFn: () => result,
    selectTimingSummaryFn: (value, input) => selectTimingSummary(value, input.axisTiming),
  })
  assert.equal(computed[0].practicalDps, summary.practicalDps)
  assert.equal(computed[0].loopDps, summary.loopDps)
  assert.equal(computed[0].idealDps, summary.idealDps)
})

test('applyAxisTiming 只更新 axisTiming，保存刷新后完整恢复', () => {
  const storage = memory()
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => storage)
  const before = structuredClone(team.current.value.input)
  assert.ok(team.applyAxisTiming(timing), team.error.value)
  const after = structuredClone(team.current.value.input)
  assert.deepEqual(after.axisTiming, timing)
  const { axisTiming, ...rest } = after
  assert.deepEqual(rest, before)
  workspace.saveAs('三窗口方案')
  const restored = createTeamStore()
  const restoredWorkspace = createPlanStore(restored, () => storage)
  assert.deepEqual(restored.current.value.input.axisTiming, timing)
  assert.equal(restoredWorkspace.active.value, '三窗口方案')
})

test('390px 紧凑布局无固定宽度溢出，输入与时间带均允许收缩', async t => {
  const server = await serverFor(t)
  await server.ssrLoadModule('/src/rotation/AxisTimingBar.vue')
  const source = readFileSync(new URL('../src/rotation/AxisTimingBar.vue', import.meta.url), 'utf8')
  const css = parse(source.match(/<style scoped>([\s\S]*?)<\/style>/)[1])
  const declarations = []
  css.walkDecls(decl => declarations.push([decl.prop, decl.value, decl.parent.parent.params]))
  assert.ok(declarations.some(([prop, value, media]) => prop === 'grid-template-columns'
    && value.includes('repeat(2, minmax(0, 1fr))') && media?.includes('max-width: 720px')))
  assert.ok(declarations.some(([prop, value]) => prop === 'min-width' && value === '0'))
  assert.ok(declarations.some(([prop, value]) => prop === 'width' && value === '100%'))
  assert.doesNotMatch(source, /(?:^|[;{]\s*)width:\s*[3-9]\d{2,}px/m)
})
