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
    buffs: ['来源行的解放 Buff'], buffIds: ['r1b'], buffTrace: [{ id: 'r1b', status: 'skill', value: .1 }],
    detail: { castTypes: ['共鸣解放'], types: ['共鸣解放'], dmgVal: 0 } },
  { idx: 1, t: 2.5, chr: 'fei', sid: 'a1', code: 'a1', name: '普攻伤害', rowIdx: 1, dmg: 100,
    detail: { castTypes: ['普攻'], types: ['普攻'], dmgVal: 100, mult: 50 } },
  { idx: 2, t: 1.5, chr: 'zhe', sid: 'a11', code: 'a11', name: '墨鹤伤害', dmg: 50, auto: true, backstage: true,
    tag: '后台协同·测试', buffs: ['墨鹤自己的 Buff'], buffIds: ['mh'], buffTrace: [{ id: 'mh', status: 'skill', value: .2 }],
    shg: [{ kind: 'coop', elem: '冷凝', add: 2, pool: 6, win: true }], hg: { v: 25.2, before: 23.8, max: 100, exec: 0, blocked: false },
    detail: { castTypes: ['共鸣解放'], types: ['普攻'], dmgVal: 50, mult: 30 } },
  { idx: 3, t: 2.2, chr: 'zhe', sid: 'a11', code: 'a11', name: '墨鹤伤害', dmg: 70, auto: true, backstage: true,
    detail: { castTypes: ['共鸣解放'], types: ['普攻'], dmgVal: 70, mult: 30 } },
  { idx: 4, t: 3.2, chr: 'jin', sid: 'e41', code: 'e41', name: '惊龙破空·熠日伤害', dmg: 40,
    detail: { castTypes: ['共鸣技能'], types: ['共鸣技能'], dmgVal: 40 } },
]
const result = { direct: 100, effect: 0, rows: [
  { hitIndexes: [0], rowIndex: 0, t: 1, chr: 'zhe', skill: 'r1', direct: 0 },
  { hitIndexes: [1], rowIndex: 1, t: 2.5, chr: 'fei', skill: 'a1', direct: 100 },
], hits, autoSources: [[2, 0, 'auto'], [3, 0, 'auto']] }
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
    else {
      assert.match(html, /1 命中<!--\[--> · 派生 2 击(?! \d)/, '手机卡片显示派生笔数，合计移入 title 防截断')
      assert.match(html, /title="派生 2 击 · 合计 120"/, '派生合计在 title 完整保留')
    }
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
  assert.ok(drawerText.includes('派生命中 · 墨鹤伤害 · 50'))
  assert.ok(drawerText.includes('引擎记录的自动派生'))
  assert.ok(drawerText.includes('技能倍率（%）'), '详情沿用逐击乘区明细')
  // 这一笔自己的类型、Buff、资源，而不是来源行的。
  assert.match(drawerText, /伤害类型\s*普攻/)
  assert.match(drawerText, /施放类型\s*共鸣解放/)
  assert.ok(drawerText.includes('墨鹤自己的 Buff'))
  assert.ok(!drawerText.includes('来源行的解放 Buff'), '不拿来源行的 Buff 顶替')
  assert.ok(drawerText.includes('4 → 6 层（+2）'), '显示这一笔的韶光增减')
  assert.ok(drawerText.includes('23.8 → 25.2 / 100（+1.4）'), '显示这一笔的偏谐值变化')
  assert.ok(drawerText.includes('后台协同·测试'))
  assert.ok(drawerText.includes('来源行：第 1 步'), '来源行信息独立标注')
  assert.ok(drawerText.includes('本页的类型、Buff 与资源均取这一笔自己的快照'))
  assert.ok(!drawerText.includes('本行直伤'), '派生命中视图不混入来源行直伤与命中列表')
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

  // 派生命中只取这一笔的快照；没有资源记录时明确提示，不拿来源行的资源补。
  const bare = await renderToString(createSSRApp(Drawer, {
    row, names: new Map([['zan', '赞妮']]), skill: { id: 'z11', name: '重击·破晓伤害', type: '重击' },
    followUp: { idx: 9, t: 5, chr: 'zan', code: 'z11', name: '重击·破晓伤害', dmg: 10,
      detail: { types: ['重击'], castTypes: ['普攻'], dmgVal: 10, mult: 50 } },
    followUpKind: 'auto',
  }))
  assert.match(bare, /data-hit-types[^>]*>重击</)
  assert.match(bare, /data-hit-casts[^>]*>普攻</)
  assert.match(bare, /引擎未记录本笔的资源增减。/)
  assert.doesNotMatch(bare, /本行直伤/, '派生命中视图不渲染来源行命中列表')

  const unknown = await renderToString(createSSRApp(Drawer, {
    row: null, names, unknownGroup: { second: 3, hits: [hit], total: 40 },
  }))
  assert.match(unknown, /来源未确认的自动命中/)
  assert.match(unknown, /不计入任何施放行汇总/)
})

test('真实折枝墨鹤的派生命中显示这一笔自己的 Buff 与资源记录', async t => {
  const server = await componentServer(t)
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  const { selectFollowUps } = await server.ssrLoadModule('/src/rotation/followUps.js')
  const { selectRowBreakdown } = await server.ssrLoadModule('/src/rotation/rowBreakdown.js')
  const { getPresetInput, getTeamView, simulateAxis } = await server.ssrLoadModule('/src/engine/bridge.js')
  // ★ multiplier-pool-resources（2026-12-10）：【韶光】默认满值 50 时，池满 ⇒ 协同命中不再产生
  //   「+2 层」账（原文「上限50点」满了就丢弃）⇒ 本断言要看的【韶光】账本（`冷凝协同`）就整段不渲染。
  //   这里把今汐的起始值显式填 0（轴行字段 `sg`，= 玩家在轴行填 0）保住鉴别力；产品默认满值由
  //   bridge.test 的 KPI 对拍与基准卡守。
  const base = getPresetInput('plan_jin')
  const jinRow = base.rows.findIndex(row => row.chr === 'jin')
  const input = { ...base, rows: base.rows.map((row, i) => i === jinRow ? { ...row, sg: 0 } : row) }
  const result = simulateAxis(input)
  const rows = result.rows.map((row, rowIndex) => ({
    rowIndex, key: `k${rowIndex}`, t: input.rows[rowIndex].t, chr: input.rows[rowIndex].chr, direct: row.direct,
  }))
  const item = selectFollowUps(rows, result).items.find(entry => entry.hit.code === 'a11')
  const row = selectRowBreakdown(result, item.ownerRowIndex)
  const names = new Map(getTeamView(input).map(member => [member.key, member.name]))
  const html = await renderToString(createSSRApp(Drawer, { row, names, followUp: item.hit, followUpKind: 'auto' }))
  const text = html.replace(/<[^>]+>/g, '')
  // 类型取引擎这一笔的记录，不硬编码普攻。
  assert.match(text, /伤害类型\s*普攻/)
  assert.match(text, /施放类型\s*共鸣解放/)
  for (const buff of item.hit.buffs) assert.ok(text.includes(buff), `应显示这一笔的 Buff：${buff}`)
  assert.match(text, /冷凝协同/)
  assert.match(text, /偏谐值槽（只读）/)
  assert.match(text, /来源行：第 6 步/)
  assert.ok(!text.includes('本行直伤'), '派生命中视图不渲染来源行命中列表')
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

