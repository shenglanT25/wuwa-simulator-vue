import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const rows = [
  { key: 'k0', rowIndex: 0, t: 1, chr: 'zhe', skill: 'r1', direct: 0, hitCount: 1 },
  { key: 'k1', rowIndex: 1, t: 2.5, chr: 'fei', skill: 'a1', direct: 100, hitCount: 1 },
]
const hits = [
  { idx: 0, t: 1, chr: 'zhe', sid: 'r1', code: 'r1', name: '共鸣解放·虚实境趣', rowIdx: 0, dmg: 0,
    detail: { castTypes: ['共鸣解放'], types: ['共鸣解放'], dmgVal: 0 } },
  { idx: 1, t: 2.5, chr: 'fei', sid: 'a1', code: 'a1', name: '普攻伤害', rowIdx: 1, dmg: 100,
    detail: { castTypes: ['普攻'], types: ['普攻'], dmgVal: 100, mult: 50 } },
  { idx: 2, t: 1.5, chr: 'zhe', sid: 'a11', code: 'a11', name: '墨鹤伤害', dmg: 50, auto: true, backstage: true,
    detail: { castTypes: ['共鸣解放'], types: ['普攻'], dmgVal: 50, mult: 30 } },
  { idx: 3, t: 2.2, chr: 'zhe', sid: 'a11', code: 'a11', name: '墨鹤伤害', dmg: 70, auto: true, backstage: true,
    detail: { castTypes: ['共鸣解放'], types: ['普攻'], dmgVal: 70, mult: 30 } },
  { idx: 4, t: 3.2, chr: 'jin', sid: 'e41', code: 'e41', name: '惊龙破空·熠日伤害', dmg: 40,
    detail: { castTypes: ['共鸣技能'], types: ['共鸣技能'], dmgVal: 40 } },
]
const result = { direct: 100, effect: 0, rows: [{ hitIndexes: [0] }, { hitIndexes: [1] }], hits,
  autoSources: [[2, 0, 'auto'], [3, 0, 'auto']] }
const names = new Map([['zhe', '折枝'], ['fei', '菲比'], ['jin', '今汐']])
const rotation = { inspectSettings: () => null }
const textOf = node => node.text + (node.children ?? []).map(textOf).join('')

async function withMedia(t, matches) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches, addEventListener() {}, removeEventListener() {} }) })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'matchMedia', previous)
    else delete globalThis.matchMedia
  })
}

test('桌面与手机轴把只读派生小行穿插在手动行之间，原施放行显示汇总', async t => {
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const props = { rows, names, result, members: [], rotation: {}, resourceRules: {}, zoneLabels: {} }
  for (const desktop of [true, false]) {
    await withMedia(t, desktop)
    const html = await renderToString(createSSRApp(View, props))
    const tag = desktop ? 'tr' : 'li'
    assert.match(html, new RegExp(`<${tag}[^>]*class="[^"]*rotation-followup[^"]*"[^>]*data-followup="2"`), '第 2 笔派生应以小行展示')
    assert.match(html, new RegExp(`<${tag}[^>]*class="[^"]*rotation-followup[^"]*"[^>]*data-followup="3"`))
    assert.match(html, /data-unknown="3"/, '无来源命中按秒列为来源未确认')
    assert.match(html, /来源未确认 · 1 笔/)
    if (desktop) assert.match(html, /data-followup-sum="0"[\s\S]{0,80}?派生 2 击 · 120/, '施放行显示派生汇总')
    else assert.match(html, /1 命中<!--\[--> · 派生 2 击 120/, '手机卡片显示派生汇总')
    assert.equal((html.match(/data-row-key=/g) ?? []).length, 2, '派生小行不写成轴行')
    assert.equal((html.match(/data-step=/g) ?? []).length, 2)
    const segment = html.slice(html.indexOf('data-followup="2"'), html.indexOf('data-followup="3"'))
    assert.doesNotMatch(segment, /<input|<select/, '派生小行不可编辑')
  }
})

test('手机派生小行显示秒数、角色·名字和伤害，点击打开只读详情', async t => {
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue.test-client.js')
  const restore = []
  for (const [key, value] of Object.entries({
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    window: new EventTarget(),
    document: Object.assign(new EventTarget(), { documentElement: { clientHeight: 800 } }),
    ResizeObserver: class { observe() {} disconnect() {} },
    cancelAnimationFrame() {},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    restore.push(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  t.after(() => restore.forEach(reset => reset()))
  const find = mountComponent(t, View, { rows, names, result, members: [], rotation, resourceRules: {}, zoneLabels: {} })
  const card = find(node => node.tag === 'li' && String(node.props.class).includes('rotation-followup'))
  assert.ok(card)
  const cardText = textOf(card)
  assert.ok(cardText.includes('1.5 秒'))
  assert.ok(cardText.includes('折枝 · 墨鹤伤害'))
  assert.ok(cardText.includes('50'))
  find(node => node.tag === 'button' && String(node.props.class).includes('followup-open')).props.onClick()
  await nextTick()
  const dialog = find(node => node.tag === 'dialog')
  assert.equal(dialog.open, true, '点击派生小行应打开行检查器')
  const drawerText = textOf(dialog)
  assert.ok(drawerText.includes('派生伤害 · 墨鹤伤害 · 50'))
  assert.ok(drawerText.includes('自动协同结算'))
  assert.ok(drawerText.includes('技能倍率（%）'), '详情沿用逐击乘区明细')
})

test('行检查器在技能名下方分开标技能类型与施放类型', async t => {
  const server = await componentServer(t)
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  const { selectRowBreakdown } = await server.ssrLoadModule('/src/rotation/rowBreakdown.js')
  const hit = { idx: 0, t: 1, chr: 'zan', sid: 'z11', code: 'z11', name: '重击·破晓伤害', rowIdx: 0, dmg: 100,
    detail: { types: ['重击'], castTypes: ['普攻'], dmgVal: 100, mult: 50 } }
  const row = selectRowBreakdown({ rows: [{ hitIndexes: [0], direct: 100, rowIndex: 0, t: 1, chr: 'zan', skill: 'z11' }], hits: [hit], spectroApplications: [] }, 0)
  const html = await renderToString(createSSRApp(Drawer, {
    row, names: new Map([['zan', '赞妮']]), skill: { id: 'z11', name: '重击·破晓伤害', type: '重击' },
  }))
  assert.match(html, /data-skill-types[^>]*>重击</, '技能类型按伤害类型标')
  assert.match(html, /data-cast-types[^>]*>普攻</, '施放类型单独标，不混同伤害类型')

  const unknown = await renderToString(createSSRApp(Drawer, {
    row: null, names, unknownGroup: { second: 3, hits: [hit], total: 40 },
  }))
  assert.match(unknown, /来源未确认的自动命中/)
  assert.match(unknown, /不计入任何施放行汇总/)
})

test('可折叠派生小行，折叠后轴行数量不变', async t => {
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue.test-client.js')
  const restore = []
  for (const [key, value] of Object.entries({
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    window: new EventTarget(),
    document: Object.assign(new EventTarget(), { documentElement: { clientHeight: 800 } }),
    ResizeObserver: class { observe() {} disconnect() {} },
    cancelAnimationFrame() {},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    restore.push(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  t.after(() => restore.forEach(reset => reset()))
  const find = mountComponent(t, View, { rows, names, result, members: [], rotation, resourceRules: {}, zoneLabels: {} })
  const toggle = find(node => node.tag === 'button' && node.props.class === 'followup-toggle')
  assert.ok(toggle)
  assert.equal(toggle.props['aria-pressed'], true)
  toggle.props.onClick()
  await nextTick()
  assert.equal(find(node => node.tag === 'li' && String(node.props.class).includes('rotation-followup')), undefined)
  assert.ok(find(node => node.tag === 'li' && node.props['data-step'] === 1))
})

