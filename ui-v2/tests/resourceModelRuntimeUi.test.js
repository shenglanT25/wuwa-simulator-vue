import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { simulateAxis } from '../src/engine/bridge.js'
import { runtimeBlockedTop, runtimeFlagLabel, runtimeStatusOf } from '../src/calculation/resourceModelRuntimeStatus.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import vue from '@vitejs/plugin-vue'

const SHA12 = /^[0-9a-f]{12}$/
const DIGEST16 = /^[0-9a-f]{16}$/
const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

// 真基准 rotation → simulateAxis 输入（与 baseline-run 同一份数据；rows 只清「本行倍率/次数/消耗」三个手填字段）
function inputOfRotation(name, extra) {
  const rot = JSON.parse(readFileSync(new URL(`../../_scripts/baseline/rotations/${name}.json`, import.meta.url), 'utf8'))
  const rows = rot.rows.map(item => ({ ...item, mult: null, times: 1, res: 0 }))
  const cardPanels = Object.fromEntries((rot.panels || []).map(panel => [panel.chr, { spec: panel.spec }]))
  return {
    version: 1, team: { main: rot.chr, sub1: '', sub2: '' }, rows, critMode: 'expect', axisInputs: {},
    ...(Object.keys(cardPanels).length ? { cardPanels, cardChain: { key: rot.chr, value: Number(rot.chain) || 0 } } : {}),
    ...(extra ?? {}),
  }
}
// ★ B5c：构建期默认开启。DEFAULT = 输入不带开关（跟随构建期常量 1）；OFF = 显式关闭（0 ⇒ legacy）；
//   ON = 显式开启。三档都从生产桥取，UI 断言只读引擎自己的读数。
const DEFAULT = simulateAxis(inputOfRotation('长离@c0')).resourceModelRuntime
const OFF = simulateAxis(inputOfRotation('长离@c0', { resourceModelRuntime: 0 })).resourceModelRuntime
const ON = simulateAxis(inputOfRotation('长离@c0', { resourceModelRuntime: 1 })).resourceModelRuntime

test('只读状态·默认臂：不带开关 ⇒ 跟随构建期常量（开启 · 已接管），读数与引擎一致', () => {
  assert.equal(DEFAULT.enabled, true, 'B5c：默认必须接管')
  assert.deepEqual(DEFAULT.flag, { compiled: 1, runtime: null, effective: 1 })
  const s = runtimeStatusOf(DEFAULT, '长离')
  assert.equal(s.enabled, true)
  assert.equal(s.stateLabel, '开启')
  assert.equal(s.effective, true)
  assert.equal(s.effectiveLabel, '已接管')
  assert.equal(s.flagLabel, '构建期默认开启', '构建期常量为 1，缺省就是接管')
  assert.equal(s.compiled, 1)
  assert.equal(s.supported, DEFAULT.admission.supported)
  assert.equal(s.blocked, 0, 'B5a 起生产件 blocked=0')
  assert.equal(s.admissionLabel, `${DEFAULT.admission.supported} / ${DEFAULT.admission.blocked}`)
  const own = DEFAULT.packages.find(item => item.chr === '长离')
  assert.equal(s.packageSha, own.sha256.slice(0, 12), '主角色某一包的源 sha 前 12 位')
  assert.equal(s.packageShaSource, '源包')
  assert.match(s.digest, DIGEST16)
})

test('只读状态·显式关闭臂：0 ⇒ 「关闭 · 未接管」，读数留痕运行期=0（不是"构建期关闭"）', () => {
  assert.equal(OFF.enabled, false)
  assert.deepEqual(OFF.flag, { compiled: 1, runtime: 0, effective: 0 })
  const s = runtimeStatusOf(OFF, '长离')
  assert.equal(s.enabled, false)
  assert.equal(s.stateLabel, '关闭')
  assert.equal(s.effective, false)
  assert.equal(s.effectiveLabel, '未接管')
  assert.equal(s.flagLabel, '运行期=0', '用户显式关掉要能看出来，不能记成构建期默认')
  assert.equal(s.compiled, 1, '输入不许改构建期常量')
  assert.equal(s.supported, 0)
  assert.equal(s.blocked, 0)
  assert.equal(s.admissionLabel, '0 / 0')
  assert.equal(s.blockedSummary, '')
  assert.deepEqual(s.blockedTop, [])
  assert.match(s.digest, DIGEST16)
  assert.match(s.packageSha, SHA12, '没接管就没有主角色包 ⇒ 退回整场包集合摘要，仍是 12 位')
  assert.equal(s.packageShaSource, '包集合')
})

test('只读状态开启：enabled/effective/准入数字/主角色包 sha/前二未准入原因都对得上引擎读数', () => {
  assert.equal(ON.enabled, true)
  const s = runtimeStatusOf(ON, '长离')
  assert.equal(s.enabled, true)
  assert.equal(s.effective, true)
  assert.equal(s.effectiveLabel, '已接管')
  assert.equal(s.flagLabel, '运行期=1')
  assert.equal(s.supported, ON.admission.supported)
  assert.equal(s.blocked, ON.admission.blocked)
  assert.equal(s.total, ON.admission.total)
  assert.ok(s.supported > 0, '至少一个资源被准入')
  // ★ B5a：B4 的 37 条 blocked 已逐条清理 ⇒ 生产件 blocked=0（真歧义必须逐条 pending，不许硬清；
  //   读数的「未准入原因」分支仍由下面构造的 blockedRuntime 守，映射不因当前为 0 而失真）。
  assert.equal(s.blocked, 0, 'B5a 起生产件 blocked=0')
  assert.ok(s.supported + s.blocked <= s.total)
  assert.equal(s.admissionLabel, `${ON.admission.supported} / ${ON.admission.blocked}`)
  const own = ON.packages.find(item => item.chr === '长离')
  assert.ok(own, '长离必须在包集合里')
  assert.equal(s.packageSha, own.sha256.slice(0, 12), '主角色某一包的源 sha 前 12 位')
  assert.equal(s.packageShaSource, '源包')
  assert.match(s.digest, DIGEST16)
  assert.deepEqual(s.blockedTop, [], 'blocked=0 时没有原因可列')
  assert.equal(s.blockedSummary, '')
  // 构造一份带未准入的结果：映射仍要按次数降序取前二（UI 分支不能因为当前为 0 而失去守）
  const blockedView = runtimeStatusOf({
    ...ON,
    admission: { ...ON.admission, blocked: 2, blockedReasons: { write: 3, kind: 1 } },
  }, '长离')
  assert.deepEqual(blockedView.blockedTop.map(item => item.label), ['写口', '类型'])
  assert.equal(blockedView.blockedSummary, '写口 3 · 类型 1')
  // 主角色换人 ⇒ 包 sha 跟着换（不是写死一个值）
  const other = ON.packages.find(item => item.chr !== '长离' && item.ok)
  assert.notEqual(runtimeStatusOf(ON, other.chr).packageSha, s.packageSha)
})

test('未准入原因取前二并翻成中文名，缺字段/0 次一律降级', () => {
  assert.deepEqual(runtimeBlockedTop({ write: 39, window: 8, kind: 21 }),
    [{ dim: 'write', label: '写口', count: 39 }, { dim: 'kind', label: '类型', count: 21 }])
  assert.deepEqual(runtimeBlockedTop({ reader: 1, unknown: 1 }).map(item => item.label), ['读者', '未知量'], '同次数按维度顺序')
  assert.deepEqual(runtimeBlockedTop({ target: 2, admission: 2 }).map(item => item.label), ['目标', '准入'])
  assert.deepEqual(runtimeBlockedTop({ window: 3 }).map(item => item.dim), ['window'])
  assert.deepEqual(runtimeBlockedTop({ write: 0 }), [], '0 次不算原因')
  assert.deepEqual(runtimeBlockedTop(undefined), [])
  assert.equal(runtimeFlagLabel(null), '—')
  assert.equal(runtimeFlagLabel({ compiled: 1, runtime: null, effective: 1 }), '构建期默认开启')
  assert.equal(runtimeFlagLabel({ compiled: 0, runtime: null, effective: 0 }), '构建期默认关闭')
  assert.equal(runtimeFlagLabel({ compiled: 1, runtime: 1, effective: 1 }), '运行期=1')
  assert.equal(runtimeFlagLabel({ compiled: 1, runtime: 0, effective: 0 }), '运行期=0')
})

test('状态字段缺失（旧结果 / 空对象 / undefined）全部降级为「—」，不抛错', () => {
  for (const raw of [{}, undefined, null, { enabled: true }]) {
    const s = runtimeStatusOf(raw, '长离')
    for (const key of ['stateLabel', 'flagLabel', 'packageSha', 'packageShaSource', 'digest', 'supported', 'blocked', 'total', 'admissionLabel']) {
      assert.equal(s[key], key === 'stateLabel' && raw?.enabled === true ? '开启' : '—', `${JSON.stringify(raw)}.${key}`)
    }
    assert.equal(s.effective, false)
    assert.equal(s.effectiveLabel, '未接管')
    assert.deepEqual(s.blockedTop, [])
  }
})

test('teamStore：开关随 input 走；默认缺省跟随构建期（接管）、显式关闭落 0 并回 legacy，旧输入不凭空加键', () => {
  const team = createTeamStore()
  const pristine = JSON.parse(JSON.stringify(team.current.value.input))
  assert.equal(Object.hasOwn(pristine, 'resourceModelRuntime'), false, '旧输入本来没有这个键')
  assert.equal(team.current.value.result.resourceModelRuntime.enabled, true, 'B5c：没有键 ⇒ 跟随构建期默认（开启）')
  assert.deepEqual(team.current.value.result.resourceModelRuntime.flag, { compiled: 1, runtime: null, effective: 1 })
  assert.ok(team.applyCalculationSettings({ resourceModelRuntime: 1 }), team.error.value)
  assert.equal(team.current.value.input.resourceModelRuntime, 1)
  assert.equal(team.current.value.result.resourceModelRuntime.enabled, true, '开关进了 input 就接管')
  assert.equal(team.current.value.result.resourceModelRuntime.flag.effective, 1)
  for (const off of [null, '', false]) {
    assert.ok(team.applyCalculationSettings({ resourceModelRuntime: 1 }), team.error.value)
    assert.ok(team.applyCalculationSettings({ resourceModelRuntime: off }), team.error.value)
    // ★ B5c：构建期默认已开启 ⇒ 删键 = 跟随默认 = 开启（用户关不掉）；显式关闭必须落成 0。
    //   0 能随方案/工作区 JSON 往返，引擎读 0 ⇒ 走 legacy（数字与旧路径逐位相同）。
    assert.equal(team.current.value.input.resourceModelRuntime, 0, `${JSON.stringify(off)} 必须落成显式 0`)
    assert.deepEqual(team.current.value.input, { ...pristine, resourceModelRuntime: 0 }, '其余字段逐位不变')
    assert.equal(team.current.value.result.resourceModelRuntime.enabled, false)
    assert.deepEqual(team.current.value.result.resourceModelRuntime.flag, { compiled: 1, runtime: 0, effective: 0 })
  }
})

test('状态块：SSR 开/关两态可读，小屏靠换行流式布局（无固定宽度/无绝对定位）', async t => {
  const server = await componentServer(t, { configFile: false, plugins: [vue()] })
  const { default: Block } = await server.ssrLoadModule('/src/calculation/ResourceModelRuntimeStatus.vue')
  const render = runtime => renderToString(createSSRApp(Block, {
    snapshot: { input: { team: { main: '长离' } }, result: { resourceModelRuntime: runtime } },
  }))
  const s = runtimeStatusOf(ON, '长离')
  const on = await render(ON)
  assert.match(on, /统一资源模型运行时（实验）/)
  assert.match(on, /开启[\s\S]{0,12}已接管/)
  assert.match(on, new RegExp(s.packageSha))
  assert.match(on, new RegExp(s.admissionLabel.replace(' / ', ' / ')))
  assert.match(on, new RegExp(s.digest))
  assert.match(on, /开关：运行期=1/)
  // B5a：生产件 blocked=0 ⇒ 不显示原因行；「未准入原因」分支用构造的 blockedRuntime 单独守。
  assert.doesNotMatch(on, /未准入原因/)
  const blockedView = runtimeStatusOf({
    ...ON,
    admission: { ...ON.admission, blocked: 2, blockedReasons: { write: 3, kind: 1 } },
  }, '长离')
  const blockedHtml = await render({
    ...ON,
    admission: { ...ON.admission, blocked: 2, blockedReasons: { write: 3, kind: 1 } },
  })
  assert.match(blockedHtml, /未准入原因：/)
  assert.match(blockedHtml, new RegExp(blockedView.blockedSummary.replace(/ /g, '\\s*')))
  const off = await render(OFF)
  assert.match(off, /关闭[\s\S]{0,12}未接管/)
  assert.match(off, /开关：运行期=0/, 'B5c：显式关闭留痕运行期 0，不再冒充"构建期关闭"')
  assert.doesNotMatch(off, /未准入原因/, '没被拒绝的资源就不显示原因行')
  // ★ B5c：默认臂（不带开关）显示「构建期默认开启 · 已接管」—— 默认开就不能骗用户说关着
  const def = await render(DEFAULT)
  assert.match(def, /开启[\s\S]{0,12}已接管/)
  assert.match(def, /开关：构建期默认开启/)
  // CSS 事实：换行流式 + min-width:0 + 长 sha 自己折行；没有固定宽度/绝对定位
  const source = read('calculation/ResourceModelRuntimeStatus.vue')
  assert.match(source, /\.runtime-cells \{[^}]*display: flex;[^}]*flex-wrap: wrap;[^}]*min-width: 0/)
  assert.match(source, /\.runtime-cell \{[^}]*min-width: 0/)
  assert.match(source, /\.runtime-hex \{[^}]*word-break: break-all/)
  assert.match(source, /\.runtime-note \{[^}]*overflow-wrap: anywhere/)
  assert.doesNotMatch(source, /position: absolute|position: fixed|width: \d+px|min-width: \d+px/)
})

test('计算口径表单：默认选项跟随构建期常量（B5c = 开启）、显式关闭落库为 0，提交随 patch 带 1 / null', async t => {
  const server = await componentServer(t, { configFile: false, plugins: [vue()] })
  const { default: Settings } = await server.ssrLoadModule('/src/calculation/CalculationSettings.vue')
  const { default: ClientSettings } = await server.ssrLoadModule('/src/calculation/CalculationSettings.vue.test-client.js')
  // 真目录 + 真输入：表单里还挂着目标/多怪/轴级输入三段，用残缺 catalog 渲染会失真（那不是被测对象）
  const { getCatalog } = await import('../src/engine/bridge.js')
  const catalog = getCatalog()
  const live = createTeamStore().current.value
  const snapshotOf = (runtime, extra) => ({
    input: { ...live.input, ...extra },
    result: { ...live.result, resourceModelRuntime: runtime },
  })
  // ① 输入没有开关（旧方案）⇒ 回填构建期默认值（读 flag.compiled，不是硬编码）
  const defaultHtml = await renderToString(createSSRApp(Settings, { snapshot: snapshotOf(DEFAULT), catalog }))
  // SSR 会给本组件自己的元素带 scoped 属性（data-v-…），legend 上也有 ⇒ 匹配时放过属性
  assert.match(defaultHtml, /<legend[^>]*>统一资源模型运行时（实验）<\/legend>/)
  assert.match(defaultHtml, /<select name="resourceModelRuntime"[^>]*value="1"/, '缺省回填构建期默认（B5c = 开启）')
  assert.match(defaultHtml, /默认跟随构建期设置（当前：开启）/)
  assert.match(defaultHtml, /<option value="0"[^>]*>关闭<\/option>/)
  assert.match(defaultHtml, /<option value="1"[^>]*>开启（实验）<\/option>/)
  assert.match(defaultHtml, /开启[\s\S]{0,12}已接管/)
  // ② 显式关闭的输入（0）⇒ 回填「关闭」，状态块同步显示未接管
  const offHtml = await renderToString(createSSRApp(Settings, { snapshot: snapshotOf(OFF, { resourceModelRuntime: 0 }), catalog }))
  assert.match(offHtml, /<select name="resourceModelRuntime"[^>]*value="0"/, '显式 0 必须回填「关闭」')
  assert.match(offHtml, /关闭[\s\S]{0,12}未接管/)
  // ③ 反向臂：把构建期常量构造成 0 ⇒ 表单跟着回填「关闭」——证明默认选项读的是 compiled，不是写死
  const compiledOffHtml = await renderToString(createSSRApp(Settings, {
    snapshot: snapshotOf({ ...OFF, flag: { compiled: 0, runtime: null, effective: 0 } }, {}), catalog,
  }))
  assert.match(compiledOffHtml, /<select name="resourceModelRuntime"[^>]*value="0"/, '构建期默认 0 ⇒ 回填关闭')
  assert.match(compiledOffHtml, /默认跟随构建期设置（当前：关闭）/)
  // ④ 显式开启的输入 ⇒ 回填「开启」
  const onHtml = await renderToString(createSSRApp(Settings, { snapshot: snapshotOf(ON, { resourceModelRuntime: 1 }), catalog }))
  assert.match(onHtml, /<select name="resourceModelRuntime"[^>]*value="1"/, '已有开关的输入要回填「开启」')
  assert.match(onHtml, /开启[\s\S]{0,12}已接管/)

  // 提交路径：用真 Vue 事件处理跑一遍（宿主渲染器 + 假 FormData），只看 patch 里的开关字段
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  globalThis.FormData = class { constructor(form) { this.values = form.values } get(key) { return this.values[key] ?? null } }
  t.after(() => {
    if (previous.FormData) Object.defineProperty(globalThis, 'FormData', previous.FormData)
    else delete globalThis.FormData
  })
  const patches = []
  const find = mountComponent(t, ClientSettings, {
    snapshot: snapshotOf(ON, { resourceModelRuntime: 1 }), catalog, onApply: patch => patches.push(patch),
  })
  const form = find(node => node.tag === 'form')
  const submit = values => {
    form.values = values
    form.props.onSubmit({ currentTarget: form, preventDefault() {} })
  }
  submit({ critMode: 'expect', resourceModelRuntime: '1' })
  await nextTick()
  assert.equal(patches.at(-1).resourceModelRuntime, 1, '开启 ⇒ patch 带 1')
  // ★ B5c：关闭仍按老契约写 null；teamStore 把 null 落成显式 0（默认开启后删键 = 回到开启）
  submit({ critMode: 'expect', resourceModelRuntime: '0' })
  await nextTick()
  assert.equal(patches.at(-1).resourceModelRuntime, null, '关闭 ⇒ patch 带 null，由 teamStore 落成显式 0')
  const team = createTeamStore()
  assert.ok(team.applyCalculationSettings(patches.at(-1)), team.error.value)
  assert.equal(team.current.value.input.resourceModelRuntime, 0, '落库是显式 0（可随方案往返）')
  assert.equal(team.current.value.result.resourceModelRuntime.enabled, false, '落库后真的走 legacy')
})
