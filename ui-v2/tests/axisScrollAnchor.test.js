import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { parse } from 'postcss'
import { nextTick, ref } from 'vue'
import { useRotationWindow } from '../src/rotation/useRotationWindow.js'
import { popoverShift } from '../src/rotation/popoverPlacement.js'

const read = name => readFileSync(new URL(`../src/rotation/${name}`, import.meta.url), 'utf8')

function desktopMedia(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', {
    configurable: true,
    value: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  })
  t.after(() => previous ? Object.defineProperty(globalThis, 'matchMedia', previous) : delete globalThis.matchMedia)
}

// 与 plan_jin_60s_ref 同形：112 手动行 + 41 派生小行（集中在第 71 行后）。
function axisItems() {
  const items = []
  let fu = 0
  for (let i = 0; i < 112; i++) {
    items.push({ kind: 'row', key: `r${i}`, t: i, order: i })
    if (i >= 70 && fu < 41) { items.push({ kind: 'auto', key: `fu${fu}`, t: i + 0.5, order: fu }); fu++ }
  }
  return items
}

// 浏览器实测外高（Edge file:// 1024×800，见 git show 2f3ed027:_work/ui-axis-scroll-jump-deepcheck.md §3）：
// 技能列换行的行 55.891px（38 行）、带派生小结的行 48.813px、普通行 48px、派生小行 30px。
// 虚拟占位常量只认 48／30，差 7.891／0.813px。
function realHeightTable() {
  const real = new Map()
  for (const item of axisItems()) {
    if (item.kind !== 'row') { real.set(item.key, 30); continue }
    const row = Number(item.key.slice(1))
    real.set(item.key, row >= 12 && row < 50 ? 55.891 : row >= 80 && row < 85 ? 48.813 : 48)
  }
  return real
}

// 按浏览器的方式布点：行的绝对位置 = 上方占位（生产件算的 before）+ 之前各行真实外高。
// measurable=false 时视口读不到行几何，等价于「占位只能按常量累计」的旧实现。
function mountWindow(real, { measurable = true } = {}) {
  const win = useRotationWindow(ref(axisItems()))
  const heightOf = item => real.get(item.key) ?? (item.kind === 'row' ? 48 : 30)
  const viewport = {
    scrollTop: 0,
    clientHeight: 510,
    querySelectorAll: () => measurable
      ? win.visible.value.map(item => ({ getBoundingClientRect: () => ({ height: heightOf(item) }) }))
      : [],
  }
  win.viewport.value = viewport
  win.measure()
  function absolute(key) {
    const shown = win.visible.value
    const index = shown.findIndex(item => item.key === key)
    if (index < 0) return null
    let y = win.before.value
    for (let i = 0; i < index; i++) y += heightOf(shown[i])
    return y
  }
  return { win, viewport, absolute }
}

// 向上慢滑：每帧退 step 像素，跟踪窗口中间那行的屏幕位置。
// 屏幕位移必须恰好等于 +step；多出来的部分就是跳变像素。
async function sweepUp({ win, viewport, absolute }, from, to, step) {
  viewport.scrollTop = from
  win.measure()
  await nextTick()
  let previous = null
  let worst = { drift: 0 }
  while (viewport.scrollTop > to) {
    viewport.scrollTop -= step
    win.measure()
    await nextTick()
    await nextTick()
    const shown = win.visible.value
    const tracked = shown[Math.floor(shown.length / 2)]
    const y = absolute(tracked.key)
    const st = viewport.scrollTop
    if (previous && previous.key === tracked.key) {
      // 屏幕位置 = 绝对偏移 − scrollTop；向上慢滑一帧应恰好 +step，其余都是跳变。
      const drift = Math.abs((y - previous.y) - (st - previous.st) - step)
      if (drift > worst.drift) worst = { drift, st, key: tracked.key, was: previous.y, now: y }
    }
    previous = { key: tracked.key, y, st }
  }
  return worst
}

test('慢滑锚点：桌面换行行按实测高度补偿，112 步向上慢滑不跳变', async t => {
  desktopMedia(t)
  const real = realHeightTable()
  // 反向自证：读不到行几何时测试自己必须能看见 7.891px 跳变，否则这条断言没有牙。
  const blind = await sweepUp(mountWindow(real, { measurable: false }), 2600, 2000, 3)
  assert.ok(blind.drift > 7, `反向自证：占位按常量累计必须判出 7.891px 跳变，实测 ${blind.drift.toFixed(3)}px`)
  assert.ok(Math.abs(blind.drift - 7.891) < 0.2, `跳变量应等于换行行与常量的差，实测 ${blind.drift.toFixed(3)}px`)
  // 换行行段：跨过 38 行 55.891px 的行。
  const wrap = await sweepUp(mountWindow(real), 2600, 2000, 3)
  assert.ok(wrap.drift < 0.2, `换行行段向上慢滑最大跳变 ${wrap.drift.toFixed(3)}px（scrollTop ${wrap.st}）`)
  // 派生小结行段：跨过 48.813px 的行与 30px 的派生小行。
  const derived = await sweepUp(mountWindow(real), 4600, 4200, 3)
  assert.ok(derived.drift < 0.2, `派生行段向上慢滑最大跳变 ${derived.drift.toFixed(3)}px（scrollTop ${derived.st}）`)
})

test('Buff 泳道共用 totalHeight，112 步长轴向上慢滑仍不跳变', async t => {
  desktopMedia(t)
  const real = realHeightTable()
  const mounted = mountWindow(real)
  const last = axisItems().at(-1)
  const heightOf = item => real.get(item.key) ?? (item.kind === 'row' ? 48 : 30)
  assert.equal(mounted.win.totalHeight.value, 112 * 48 + 41 * 30, '初始占位高度必须包含手动行与派生小行')
  assert.equal(mounted.win.totalHeight.value, mounted.win.offsetOf(axisItems().length - 1) + heightOf(last), '覆盖层与滚动窗口必须读取同一 metrics')
  assert.equal(mounted.win.offsetAtTime(-1), 0, '负时间钳制到轴首')
  assert.equal(mounted.win.offsetAtTime(0.25), 12, '行间时间按展示列表像素插值')
  assert.equal(mounted.win.offsetAtTime(0.5), 24, '同一手动行区间内连续插值')
  const firstFollowUp = axisItems().findIndex(item => item.kind === 'auto')
  assert.equal(mounted.win.offsetAtTime(axisItems()[firstFollowUp].t), mounted.win.offsetOf(firstFollowUp), '派生小行时刻映射到其真实偏移')
  assert.equal(mounted.win.offsetAtTime(999), mounted.win.totalHeight.value, '超过末行钳制到 totalHeight')
  const worst = await sweepUp(mounted, 4600, 4200, 3)
  assert.equal(mounted.win.totalHeight.value, mounted.win.offsetOf(axisItems().length - 1) + heightOf(last), '实测高度回填后仍保持同一累计口径')
  assert.ok(worst.drift < 0.2, `112 步长轴慢滑最大跳变 ${worst.drift.toFixed(3)}px`)
})

test('Buff 泳道补表格表头高度：<thead> 实测多少就整体下移多少', t => {
  desktopMedia(t)
  const items = ref([{ kind: 'row', key: 'r0', t: 0, order: 0 }, { kind: 'row', key: 'r1', t: 1, order: 1 }])
  const win = useRotationWindow(items)
  const thead = { getBoundingClientRect: () => ({ height: 36.08 }) }
  win.viewport.value = {
    scrollTop: 0, clientHeight: 400,
    querySelectorAll: () => win.visible.value.map(() => ({ getBoundingClientRect: () => ({ height: 48 }) })),
    querySelector: selector => selector === '.rotation-table thead' ? thead : null,
  }
  win.measure()
  assert.equal(win.headerHeight.value, 36.08, '泳道坐标原点是表格顶部，必须带上表头高度')
  // 手机卡片没有 thead：实测 0，不能凭常量猜。
  thead.getBoundingClientRect = () => ({ height: 0 })
  win.measure()
  assert.equal(win.headerHeight.value, 0)
  // 泳道桥接把表头高度加进 offsetOf / offsetAtTime / totalHeight（三处同源），RotationView 只接不重算。
  const lanes = read('useBuffLanes.js')
  assert.match(lanes, /const offsetOfRow = rowIndex => headerHeight\.value \+ offsetOf\(/)
  assert.match(lanes, /const offsetAt = time => headerHeight\.value \+ offsetAtTime\(time\)/)
  assert.match(lanes, /const height = computed\(\(\) => headerHeight\.value \+ totalHeight\.value\)/)
  const view = read('RotationView.vue')
  assert.match(view, /useBuffLanes\(props, \{ displayItems, offsetOf, offsetAtTime, totalHeight, headerHeight/)
  assert.match(view, /:total-height="buffTotalHeight"/)
  assert.match(view, /:offset-at-time="buffOffsetAtTime"/)
})

test('添加行浮窗按触发按钮夹进视口，窄屏不被左侧截断', () => {
  // 390px 实测：轴头换行后「添加行」按钮右缘 70.4，浮窗宽 320 → 左缘 −249.6（Wu 的截图）。
  assert.equal(popoverShift(70.4, 320, 390), 265.6)
  assert.equal(popoverShift(390 - 16, 320, 390), 0)
  const menu = read('AxisAddRowMenu.vue')
  assert.match(menu, /@toggle="place"/, '展开时按触发按钮定位')
  assert.match(menu, /popoverShift\(rect\.right, popover\.width, document\.documentElement\.clientWidth\)/)
  assert.match(menu, /:style="\{ insetInlineEnd: `\$\{-shift\}px` \}"/, '水平偏移落到浮窗样式')
  assert.match(menu, /'is-up': up/)
  const sheet = parse(read('rotation.css'))
  let upRule = null
  sheet.walkRules(rule => { if (rule.selector === '.add-row-popover.is-up') upRule = rule })
  assert.ok(upRule?.nodes.some(node => node.prop === 'top' && node.value === 'auto'), '向上展开改锚底边')
  assert.ok(upRule?.nodes.some(node => node.prop === 'bottom'), '向上展开改锚底边')
})