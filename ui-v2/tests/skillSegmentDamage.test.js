import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { selectSegmentDamageSummary } from '../src/rotation/rowBreakdown.js'

// 行检查器分段倍率／伤害（parallel/skill-segments-frame-editor）：
// 所有有 hits 的技能始终显示分段倍率；段模式额外按真实 segmentIndex 显示段伤害；
// **轴行主表仍只显示技能总伤害（row.direct），不拆**；聚合模式逐段显示「—」，并单列整数直伤聚合总值。

const SEG = { 0: 15596.87, 1: 30274.32 }
const segmentRow = () => ({
  rowIndex: 0, chr: 'zan', skill: 'z13', t: 60, direct: SEG[0] + SEG[1],
  hitIndexes: [0, 1, 2], spectroApplications: [],
  hits: [
    { idx: 0, segAction: true, castSegs: 2, dmg: 0, t: 60, name: '重斩·终夜伤害', detail: { types: ['重击'], castTypes: ['常态攻击'] }, factors: [] },
    { idx: 1, segmentIndex: 0, castSegs: 2, dmg: SEG[0], t: 60.15, name: '重斩·终夜伤害', detail: { types: ['重击'], castTypes: ['常态攻击'] }, factors: [] },
    { idx: 2, segmentIndex: 1, castSegs: 2, dmg: SEG[1], t: 60.5, name: '重斩·终夜伤害', detail: { types: ['重击'], castTypes: ['常态攻击'] }, factors: [] },
  ],
})
// 旧聚合模式：整技能一笔，没有 segmentIndex / segAction。
const aggregateRow = () => ({
  rowIndex: 1, chr: 'zan', skill: 'z13', t: 61, direct: 51610.42, hitIndexes: [3], spectroApplications: [],
  hits: [{ idx: 3, dmg: 51610.42, t: 61, name: '重斩·终夜伤害', detail: { types: ['重击'], castTypes: ['常态攻击'] }, factors: [] }],
})
// 生产里大多数技能只有 hits，没有 segments；行检查器仍必须显示分段倍率。
const plainSkill = { id: 'a01', name: '普攻第一段伤害', hits: [51.08, 76.5], coopSegments: [1] }
const plainAggregateRow = () => ({
  rowIndex: 2, chr: 'fei', skill: 'a01', t: 62, direct: 127.58, hitIndexes: [4], spectroApplications: [],
  hits: [{ idx: 4, dmg: 127.58, t: 62, name: '普攻第一段伤害', detail: { types: ['普攻'], castTypes: ['常态攻击'] }, factors: [] }],
})

const ssrServer = async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  return server
}

const renderDrawer = async (server, row, skill = { id: 'z13', name: '重斩·终夜伤害', hits: [135.2, 262.43] }) => {
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  return renderToString(createSSRApp({ render: () => h(Drawer, {
    row, names: new Map([['zan', '赞妮']]), selectedHit: 0, skill, showShaoguangSummary: false,
    followUp: null, followUpKind: '', unknownGroup: null, followUpSummary: null, applySegment: () => true,
  }) }))
}

test('汇总纯函数：段模式给 段N伤害 明细 + 行总直伤；旧聚合模式返回 null', () => {
  const summary = selectSegmentDamageSummary(segmentRow())
  assert.deepEqual(summary.parts.map(part => part.label), ['段1伤害', '段2伤害'])
  assert.deepEqual(summary.parts.map(part => part.dmg), [SEG[0], SEG[1]])
  assert.equal(summary.total, SEG[0] + SEG[1])
  assert.equal(summary.direct, segmentRow().direct, 'Z 取行自带总直伤（轴主表显示的就是它）')
  assert.equal(summary.castSegs, 2)
  assert.equal(summary.skipped, 0)
  // 旧聚合模式：没有段账本 ⇒ null（调用方据此保持原显示）
  assert.equal(selectSegmentDamageSummary(aggregateRow()), null)
  assert.equal(selectSegmentDamageSummary({ hits: [] }), null)
  assert.equal(selectSegmentDamageSummary(null), null)
})

test('汇总纯函数：段行乱序也按段号排；只打了一半时 skipped 记差；单段照样成文', () => {
  const row = segmentRow()
  row.hits = [row.hits[0], row.hits[2], row.hits[1]]
  const summary = selectSegmentDamageSummary(row)
  assert.deepEqual(summary.parts.map(part => part.index), [0, 1])
  assert.equal(summary.total, row.direct)
  const partial = segmentRow()
  partial.hits = partial.hits.slice(0, 2)
  assert.equal(selectSegmentDamageSummary(partial).skipped, 1)
  const single = segmentRow()
  single.hits = [{ idx: 0, segAction: true, castSegs: 1, dmg: 0 }, { idx: 1, segmentIndex: 0, castSegs: 1, dmg: 42.5 }]
  single.direct = 42.5
  const one = selectSegmentDamageSummary(single)
  assert.deepEqual(one.parts.map(part => part.label), ['段1伤害'])
  assert.equal(one.castSegs, 1)
})

test('SSR 行检查器：段模式显示分段倍率／真实段伤害，并保留原汇总与逐段标签', async t => {
  const row = segmentRow()
  row.hits = [row.hits[0], row.hits[2], row.hits[1]] // 账本乱序也必须按 segmentIndex 归位
  const html = await renderDrawer(await ssrServer(t), row)
  assert.equal(html.match(/data-seg-mult-row=/g)?.length, 2, '分段倍率始终按 skill.hits 显示')
  assert.equal(html.match(/data-seg-damage-row=/g)?.length, 2, '只有真实段账本才标记段伤害行')
  assert.match(html, /段1倍率/)
  assert.match(html, /段2倍率/)
  assert.match(html, /135\.2%/)
  assert.match(html, /262\.43%/)
  const table = html.match(/<table[^>]*class="seg-damage-table"[^>]*>[\s\S]*?<\/table>/)?.[0] ?? ''
  assert.match(table, /段1 15,597/)
  assert.match(table, /段2 30,274/)
  assert.match(table, /直伤聚合总值/)
  assert.match(table, /data-seg-aggregate-total[^>]*>45,871</)
  assert.equal(html.match(/data-seg-damage-summary/g)?.length, 1, '整行只出现一次汇总')
  assert.match(html, /段伤害：/)
  assert.match(html, /段1伤害 15,597/)
  assert.match(html, /段2伤害 30,274/)
  assert.match(html, /本行总直伤 45,871/)
  // 逐段标签（SegmentHitMeta）：每段自己的伤害
  assert.equal(html.match(/data-seg-dmg/g)?.length, 2)
  assert.match(html, /本段伤害 15,597/)
  assert.match(html, /本段伤害 30,274/)
  assert.match(html, /第 1\/2 段/)
  assert.match(html, /第 2\/2 段/)
  // 行级总览与汇总口径一致
  assert.match(html, /本行直伤 45,871/)
})

test('SSR 行检查器：旧聚合模式不虚构逐段伤害，显示缺失标记与整数直伤聚合总值', async t => {
  const row = aggregateRow()
  const rawDirect = row.direct
  const html = await renderDrawer(await ssrServer(t), row)
  assert.equal(html.match(/data-seg-mult-row=/g)?.length, 2)
  assert.equal(html.match(/data-seg-damage-row=/g)?.length ?? 0, 0)
  assert.match(html, /段1倍率/)
  assert.match(html, /段2倍率/)
  assert.match(html, /段1 —/)
  assert.match(html, /段2 —/)
  assert.match(html, /直伤聚合总值/)
  assert.match(html, /data-seg-aggregate-total[^>]*>51,610</)
  assert.doesNotMatch(html, /当前聚合结算/)
  assert.doesNotMatch(html, /段1伤害|段2伤害/)
  assert.doesNotMatch(html, /data-seg-damage-summary/)
  assert.doesNotMatch(html, /data-segment-hit-meta/)
  assert.doesNotMatch(html, /本段伤害/)
  assert.match(html, /本行直伤 51,610/)
  assert.match(html, /命中 1 · 重斩·终夜伤害 · 51,610/)
  assert.equal(row.direct, rawDirect, '显示层不得改写底层精度')
})

test('SSR 行检查器：没有 segments 的普通技能也显示 hits 倍率，且位于技能原文与帧表入口之间', async t => {
  const html = await renderDrawer(await ssrServer(t), plainAggregateRow(), plainSkill)
  assert.equal(html.match(/data-seg-mult-row=/g)?.length, 2)
  assert.equal(html.match(/data-seg-damage-row=/g)?.length ?? 0, 0)
  assert.match(html, /段1倍率/)
  assert.match(html, /段2倍率/)
  assert.match(html, /51\.08%/)
  assert.match(html, /76\.5%/)
  assert.match(html, /段1 —/)
  assert.match(html, /段2 —/)
  assert.match(html, /data-seg-aggregate-total[^>]*>128</)
  assert.doesNotMatch(html, /当前聚合结算/)
  assert.doesNotMatch(html, /段1伤害|段2伤害/)
  const titleAt = html.indexOf('技能分段倍率／伤害')
  assert.ok(titleAt > html.indexOf('技能原文'), '分段展示应紧跟技能原文之后')
  assert.ok(titleAt < html.indexOf('编辑技能帧表'), '分段展示应在帧表入口之前')
})

test('聚合总值只取 row.direct：缺失时不从 hits 反推', async t => {
  const row = { ...plainAggregateRow(), direct: undefined }
  const html = await renderDrawer(await ssrServer(t), row, plainSkill)
  assert.doesNotMatch(html, /data-seg-aggregate-total/)
  assert.doesNotMatch(html, /data-seg-mobile-total/)
})

test('SSR 行检查器：手机卡片具备段号、倍率、协同与段伤害／聚合结算结构', async t => {
  const server = await ssrServer(t)
  const segmentHtml = await renderDrawer(server, segmentRow())
  const cards = [...segmentHtml.matchAll(/<article[^>]*data-seg-mobile-step="(\d+)"[^>]*>([\s\S]*?)<\/article>/g)]
  assert.equal(cards.length, 2)
  const expectedDamage = ['15,597', '30,274']
  for (const [index, match] of cards.entries()) {
    const card = match[2]
    assert.match(card, new RegExp(`段${index + 1}`))
    assert.match(card, new RegExp(`段${index + 1}倍率`))
    assert.match(card, /协同标记/)
    assert.match(card, /段伤害/)
    assert.match(card, new RegExp(`段${index + 1} ${expectedDamage[index]}`))
    assert.match(card, /data-seg-mult/)
    assert.match(card, /data-seg-coop/)
    assert.match(card, /data-seg-mobile-damage/)
  }
  assert.match(segmentHtml, /data-seg-mobile-total[^>]*>直伤聚合总值 45,871</)
  const aggregateHtml = await renderDrawer(server, plainAggregateRow(), plainSkill)
  const firstAggregateCard = aggregateHtml.match(/<article[^>]*data-seg-mobile-step="0"[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? ''
  assert.match(firstAggregateCard, /段1 —/)
  assert.match(firstAggregateCard, /data-seg-aggregate/)
  assert.doesNotMatch(firstAggregateCard, /段1伤害/)
  assert.match(aggregateHtml, /data-seg-mobile-total[^>]*>直伤聚合总值 128</)
})

test('桌面行检查器加宽：长标题截断，倍率与伤害数字右对齐', () => {
  const drawer = readFileSync(new URL('../src/rotation/RowBreakdownDrawer.vue', import.meta.url), 'utf8')
  const segments = readFileSync(new URL('../src/rotation/SkillDamageSegments.vue', import.meta.url), 'utf8')
  assert.match(drawer, /width:\s*min\(48rem,\s*calc\(100vw - 20rem\)\)/, '桌面抽屉从 34rem 加宽到 48rem，并保留左侧上下文')
  assert.match(drawer, /\.drawer-row-title\s*\{[^}]*overflow:\s*hidden;[^}]*text-overflow:\s*ellipsis;[^}]*white-space:\s*nowrap/, '长技能标题单行省略')
  assert.match(drawer, /\.drawer-row-time\s*\{[^}]*font-variant-numeric:\s*tabular-nums/, '时间数字等宽')
  assert.match(segments, /\.seg-damage-table \.seg-number\s*\{[^}]*text-align:\s*end;[^}]*font-variant-numeric:\s*tabular-nums/, '倍率与伤害列右对齐并使用等宽数字')
})

test('轴行主表不拆段：桌面表格与移动卡片各只显示 row.direct 一个数', () => {
  const desktop = readFileSync(new URL('../src/rotation/AxisRotationTable.vue', import.meta.url), 'utf8')
  const card = readFileSync(new URL('../src/rotation/AxisRowCard.vue', import.meta.url), 'utf8')
  for (const [name, source] of [['AxisRotationTable', desktop], ['AxisRowCard', card]]) {
    assert.match(source, /row\.direct/, `${name} 仍按行总直伤显示`)
    assert.doesNotMatch(source, /segmentIndex|data-seg-/, `${name} 不许出现段拆分`)
  }
})