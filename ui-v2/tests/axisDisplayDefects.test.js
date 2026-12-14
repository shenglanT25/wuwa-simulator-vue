import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { parse } from 'postcss'
import { ref } from 'vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer } from './helpers/componentHost.js'
import { menuFitsAbove, MORE_MENU_SPACE, popoverShift } from '../src/rotation/popoverPlacement.js'
import { useRowFocus } from '../src/rotation/useRowFocus.js'
import { useRotationWindow } from '../src/rotation/useRotationWindow.js'
import { skillOptionLabel } from '../src/rotation/skillOptions.js'

const read = name => readFileSync(new URL(`../src/rotation/${name}`, import.meta.url), 'utf8')
const css = name => parse(read(name))
function ruleOf(sheet, selector) {
  let found = null
  sheet.walkRules(rule => { if (rule.selector === selector) found = rule })
  return found
}
const has = (rule, prop, value) => rule?.nodes.some(node => node.prop === prop && (value === undefined || node.value === value))

test('手机主信息两行：代码行与完整技能说明行各自省略，不互相挤占', async t => {
  const server = await componentServer(t)
  const { default: Card } = await server.ssrLoadModule('/src/rotation/AxisRowCard.vue.test-client.js')
  const html = await renderToString(createSSRApp(Card, {
    row: { key: 'r1', rowIndex: 0, t: 0, chr: 'jin', skill: 'a2', direct: 5581.58, hitCount: 1 },
    names: new Map([['jin', '今汐']]), skills: [], rowCount: 3, description: '浮光霁寒 · 第二段', mode: '',
  }))
  assert.match(html, /<strong><span class="axis-kind is-skill">技能<\/span> · 今汐 · a2<\/strong><small>浮光霁寒 · 第二段<\/small>/)
  const sheet = css('rotation.css')
  assert.ok(has(ruleOf(sheet, '.card-title'), 'display', 'grid'), '主信息应为两行网格')
  const line = ruleOf(sheet, '.card-title strong, .card-title small')
  for (const prop of ['overflow', 'text-overflow', 'white-space']) assert.ok(has(line, prop), `每行独立省略：缺 ${prop}`)
})

test('更多菜单上方空间不足时向下展开，首行不被视口裁剪', () => {
  assert.equal(menuFitsAbove(0), false)
  assert.equal(menuFitsAbove(MORE_MENU_SPACE - 1), false)
  assert.equal(menuFitsAbove(MORE_MENU_SPACE), true)
  const card = read('AxisRowCard.vue')
  assert.match(card, /@toggle="placeMenu"/, '展开时按行位置判定方向')
  assert.match(card, /closest\('\.rotation-viewport'\)/, '上方空间以滚动视口为基准')
  assert.match(card, /menuFitsAbove\(spaceAbove\)/)
  assert.match(card, /:class="\{ 'is-down': menuDown \}"/)
  const down = ruleOf(css('rotation.css'), '.card-more-menu.is-down')
  assert.ok(has(down, 'bottom', 'auto') && has(down, 'top'), '向下展开时改锚顶边')
})

test('徽标说明保持悬浮，按触发位置夹在视口内，下方不足时向上展开', () => {
  // 水平夹位：左缘越界右移、右缘越界左移、宽裕时不动（390px 触发右缘 203、浮窗 320 即 Wu 截图形状）
  assert.equal(popoverShift(203, 320, 390), 133)
  assert.equal(popoverShift(370, 320, 390), 0)
  assert.equal(popoverShift(380, 320, 390), -6)
  assert.equal(popoverShift(1200, 320, 1280), 0)
  const legend = read('AxisBadgeLegend.vue')
  assert.match(legend, /@toggle="place"/, '展开时按触发按钮位置定位')
  assert.match(legend, /popoverShift\(rect\.right, box\.width, document\.documentElement\.clientWidth\)/)
  assert.match(legend, /insetInlineEnd: `\$\{-shift\}px`/, '水平偏移落到浮窗样式')
  assert.match(legend, /'is-up': up/)
  const sheet = css('axisRowClarity.css')
  assert.ok(has(ruleOf(sheet, '.badge-legend dl'), 'position', 'absolute'), '窄屏与桌面都保持悬浮')
  assert.ok(has(ruleOf(sheet, '.badge-legend dl.is-up'), 'bottom'), '向上展开改锚底边')
  let staticMobile = false
  sheet.walkAtRules('media', rule => rule.walkRules(inner => {
    if (inner.selector.includes('.badge-legend') && has(inner, 'position', 'static')) staticMobile = true
  }))
  assert.equal(staticMobile, false, '不再就地展开')
})

test('虚拟窗口按真实高度累计派生小行，112 步慢滑向上占位补偿不跳变', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) })
  t.after(() => previous ? Object.defineProperty(globalThis, 'matchMedia', previous) : delete globalThis.matchMedia)
  // 112 手动行 + 41 派生小行集中在第 71 行后，复现「八九十行以上才跳」的长轴形状。
  const items = []
  let fu = 0
  for (let i = 0; i < 112; i++) {
    items.push({ kind: 'row', key: `r${i}`, t: i, order: i })
    if (i >= 70 && fu < 41) { items.push({ kind: 'auto', key: `fu${fu}`, t: i + 0.5, order: fu }); fu++ }
  }
  const win = useRotationWindow(ref(items))
  win.viewport.value = { scrollTop: 0, clientHeight: 510 }
  win.measure()
  assert.equal(win.offsetOf(items.length - 1) + 96, 112 * 96 + 41 * 44, '派生小行按 44px 累计，不再按行高')
  win.viewport.value.scrollTop = 9000
  win.measure()
  let first = win.visible.value[0]
  let before = win.before.value
  let jumps = 0
  for (let s = 9000; s > 7000; s -= 3) {
    win.viewport.value.scrollTop = s
    win.measure()
    const nowFirst = win.visible.value[0]
    const nowBefore = win.before.value
    if (nowFirst.key !== first.key) {
      const enteredHeight = nowFirst.kind === 'row' ? 96 : 44
      if (before - nowBefore !== enteredHeight) jumps++
      first = nowFirst
      before = nowBefore
    }
  }
  assert.equal(jumps, 0, '向上慢滑跨边界时占位补偿必须等于进入窗口的真实行高（旧实现派生行按 96 补偿会跳 52px）')
})

test('桌面技能名直接显示在单元格可换行，下拉只作透明编辑层', async t => {
  const server = await componentServer(t)
  const { default: Fields } = await server.ssrLoadModule('/src/rotation/AxisRowFields.vue.test-client.js')
  const skill = { id: 'a2', name: '浮光霁寒·第二段', group: '浮光霁寒', branch: '普攻' }
  const members = [{ key: 'jin', name: '今汐', skills: [skill] }]
  const html = await renderToString(createSSRApp(Fields, {
    row: { key: 'r1', rowIndex: 0, t: 0.5, chr: 'jin', skill: 'a2' }, members, names: new Map(), mode: '',
  }))
  const label = skillOptionLabel(skill)
  assert.ok(html.includes(`class="axis-skill-name">${label}</span>`), `完整技能名应直接可见：${label}`)
  assert.match(html, /aria-label="第 1 步技能"/, '编辑下拉保留')
  const sheet = css('rotation.css')
  assert.ok(has(ruleOf(sheet, '.rotation-table tr[data-step] td.axis-skill-td'), 'white-space', 'normal'), '技能列允许换行（ specificity 须压过基础 nowrap 规则）')
  assert.ok(!has(ruleOf(sheet, '.axis-skill-name'), 'white-space', 'nowrap'))
  assert.ok(has(ruleOf(sheet, '.axis-skill-cell select.axis-field'), 'opacity', '0'), '下拉为透明编辑层')
  const eventRules = []
  css('axisRowClarity.css').walkRules(rule => { if (rule.selector === '.event-field') eventRules.push(rule) })
  assert.ok(eventRules.some(rule => has(rule, 'white-space', 'normal')), '事件摘要允许换行')
})

test('最新编辑行聚焦跟随最近一次成功编辑，失败提交不抢焦点', () => {
  const rotation = {
    updateRow: (key, field, value) => value !== 'bad',
    applyRowOverrides: (key, draft) => draft.bad ? '失败' : '',
    saveRowResources: (key, draft) => draft.bad ? { error: '失败' } : { count: 1 },
  }
  const inspectedKey = ref('r1')
  const focus = useRowFocus({ rotation }, inspectedKey)
  assert.equal(focus.lastEditedKey.value, null)
  focus.updateRow('r1', 't', 2)
  assert.equal(focus.lastEditedKey.value, 'r1')
  focus.updateRow('r2', 't', 'bad')
  assert.equal(focus.lastEditedKey.value, 'r1', '失败编辑不移动焦点')
  focus.updateRow('r2', 'skill', 'a1')
  assert.equal(focus.lastEditedKey.value, 'r2', '焦点跟随最新编辑行')
  assert.equal(focus.applyOverrides({ bad: true }), '失败')
  assert.equal(focus.lastEditedKey.value, 'r2')
  assert.equal(focus.applyOverrides({ mult: 2 }), '')
  inspectedKey.value = 'r3'
  assert.deepEqual(focus.saveResources({ res: 1 }, false), { count: 1 })
  assert.equal(focus.lastEditedKey.value, 'r3')
  assert.equal(focus.markEdited(null), null)
  assert.equal(focus.lastEditedKey.value, 'r3')
  const view = read('RotationView.vue')
  assert.match(view, /:last-edited-key="lastEditedKey"/, '桌面表格接收聚焦行')
  assert.match(view, /:last-edited="lastEditedKey === item.key"/, '手机卡片接收聚焦行')
  const selectors = []
  css('axisRowClarity.css').walkRules(rule => { if (rule.selector.includes('is-last-edited')) selectors.push(rule.selector) })
  assert.ok(selectors.some(s => s.startsWith('.rotation-table tr.is-last-edited')), '桌面有聚焦样式')
  assert.ok(selectors.some(s => s.startsWith('.rotation-cards li.is-last-edited')), '手机有聚焦样式')
})

test('长轴滚动：未跨行边界时可见列表引用稳定，滚动事件按帧合并', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) })
  t.after(() => previous ? Object.defineProperty(globalThis, 'matchMedia', previous) : delete globalThis.matchMedia)
  const items = ref(Array.from({ length: 120 }, (_, i) => ({ kind: 'row', key: `r${i}`, t: i, order: i })))
  const win = useRotationWindow(items)
  win.viewport.value = { scrollTop: 0, clientHeight: 600 }
  win.measure()
  assert.equal(win.virtual.value, true)
  const first = win.visible.value
  assert.ok(first.length > 0 && first.length < 120, '只挂载视口附近的行')
  win.viewport.value.scrollTop = 10
  win.measure()
  assert.equal(win.visible.value, first, '同一行窗口内滚动不应触发可见行整体重渲染')
  win.viewport.value.scrollTop = 400
  win.measure()
  assert.notEqual(win.visible.value, first, '跨过行边界后窗口前移')
  assert.ok(win.before.value > 0, '上方占位维持完整滚动范围')
  let pending = null
  const prevRaf = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame')
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: fn => { pending = fn; return 1 } })
  t.after(() => prevRaf ? Object.defineProperty(globalThis, 'requestAnimationFrame', prevRaf) : delete globalThis.requestAnimationFrame)
  win.viewport.value.scrollTop = 800
  win.queueMeasure()
  win.queueMeasure()
  assert.ok(pending, '滚动事件进入帧队列')
  const before = win.visible.value
  pending()
  assert.notEqual(win.visible.value, before, '帧回调读取最新滚动位置')
})