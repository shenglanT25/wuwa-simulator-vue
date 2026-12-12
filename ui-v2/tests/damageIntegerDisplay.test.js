import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { formatDamage, formatDps } from '../src/format/damage.js'
import { teamCompareCsv, formatTeamCompareCell } from '../src/analysis/teamCompareView.js'
import { teamMatrixCsv, formatMatrixCell } from '../src/analysis/teamMatrixView.js'

// 伤害数字显示口径（Wu 2026-12-10）：界面只显示整数 + 千分位；底层计算 / 排序 / 导出保持完整精度。
// 本文件同时守三件事：① 取整发生在显示层；② 主要展示面都走同一个 formatDamage；
// ③ 行检查器的「编辑技能帧表」入口对所有有 hits 的技能可用（不依赖 segments）。

const INTEGER = /^-?\d{1,3}(,\d{3})*$/

function assertIntegerText(text, label) {
  // 文本里可能带「段N伤害」「本行直伤」等前缀：取最后一个数字 token 判定。
  const tokens = String(text).match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []
  assert.ok(tokens.length > 0, `${label} 应含数字，实得「${text}」`)
  const value = tokens.at(-1)
  assert.match(value, INTEGER, `${label} 必须是整数千分位，实得「${text}」`)
}

const ssrServer = async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  return server
}

test('formatDamage / formatDps：四舍五入到整数并带千分位', () => {
  assert.equal(formatDamage(1234.56), '1,235')
  assert.equal(formatDamage(1234.4), '1,234')
  assert.equal(formatDamage(0), '0')
  assert.equal(formatDamage(-1234.5), '-1,235')
  assert.equal(formatDamage(1234567.89), '1,234,568')
  assert.equal(formatDps(987.65), '988')
  // 显示层只读值：入参本身不被打字机化（底层精度仍留给计算/缓存/排序/导出）
  const raw = 1234.56
  formatDamage(raw)
  assert.equal(raw, 1234.56)
})

test('formatDamage / formatDps：负零与四舍五入边界统一为整数口径', () => {
  for (const format of [formatDamage, formatDps]) {
    assert.equal(format(-0.4), '0')
    assert.equal(format(-0.49), '0')
    assert.equal(format(-0), '0')
    assert.equal(format(-Number.MIN_VALUE), '0')
    assert.equal(format(-0.5), '-1', '恰好半整数仍按四舍五入，不归零')
    assert.equal(format(-0.500001), '-1')
    assert.equal(format(0.4), '0')
    assert.equal(format(0.49), '0')
    assert.equal(format(0.5), '1')
    assert.equal(format(-1.4), '-1')
    assert.equal(format(-1.5), '-2')
    assert.equal(format(-1234.5), '-1,235')
  }
})

test('TopSummaryBar：总伤害与平均 DPS 显示整数，三窗口伤害与 DPS 同口径', async t => {
  const server = await ssrServer(t)
  const { default: TopSummaryBar } = await server.ssrLoadModule('/src/layout/TopSummaryBar.vue')
  const result = {
    total: 1234.56, duration: 12.5, direct: 1000.4, effect: 234.16,
    hits: [{ t: 1, dmg: 1234.56, chr: 'a' }], effectDetails: [], rows: [], cumulative: [], buffs: [],
  }
  const html = await renderToString(createSSRApp(TopSummaryBar, {
    result, members: [], timingSummary: { practicalDamage: 1234.56, practicalDps: 98.76, loopDamage: 4321.09, loopDps: 12.34 },
  }))
  assert.match(html, /<dd[^>]*data-total[^>]*>1,235<\/dd>/)
  assert.doesNotMatch(html, /1,234\.56/, '界面不许出现小数伤害')
  assert.match(html, />1,235</, '三窗口伤害同样取整')
  assert.match(html, />99</, '实战 DPS 取整')
})

// 与 skillSegmentDamage.test.js 同形：段模式行 + 只有 hits 的普通行。
const segmentRow = () => ({
  rowIndex: 0, chr: 'zan', skill: 'z13', t: 60, direct: 15596.87 + 30274.32,
  hitIndexes: [0, 1, 2], spectroApplications: [],
  hits: [
    { idx: 0, segAction: true, castSegs: 2, dmg: 0, t: 60, name: '重斩·终夜伤害', detail: { types: ['重击'], castTypes: ['常态攻击'] }, factors: [] },
    { idx: 1, segmentIndex: 0, castSegs: 2, dmg: 15596.87, t: 60.15, name: '重斩·终夜伤害', detail: { types: ['重击'], castTypes: ['常态攻击'] }, factors: [] },
    { idx: 2, segmentIndex: 1, castSegs: 2, dmg: 30274.32, t: 60.5, name: '重斩·终夜伤害', detail: { types: ['重击'], castTypes: ['常态攻击'] }, factors: [] },
  ],
})
const plainRow = () => ({
  rowIndex: 1, chr: 'fei', skill: 'a01', t: 62, direct: 127.58, hitIndexes: [3], spectroApplications: [],
  hits: [{ idx: 3, dmg: 127.58, t: 62, name: '普攻第一段伤害', detail: { types: ['普攻'], castTypes: ['常态攻击'] }, factors: [] }],
})
// 生产里大多数技能只有 hits（没有 segments）：帧表入口必须照样出现。
const plainSkill = { id: 'a01', name: '普攻第一段伤害', hits: [51.08, 76.5], coopSegments: [1] }
const segmentSkill = { id: 'z13', name: '重斩·终夜伤害', hits: [135.2, 262.43] }

const renderDrawer = async (server, row, skill) => {
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  return renderToString(createSSRApp({ render: () => h(Drawer, {
    row, names: new Map([['zan', '赞妮'], ['fei', '菲比']]), selectedHit: 0, skill, showShaoguangSummary: false,
    followUp: null, followUpKind: '', unknownGroup: null, followUpSummary: null, applySegment: () => true,
    segmentOverrides: {}, saveSegmentOverride: () => '', resetSegmentOverride: () => '',
    exportSegmentOverrides: () => '', importSegmentOverrides: () => '',
  }) }))
}

test('行检查器：逐击、逐段、行直伤只显示整数（无小数点）', async t => {
  const html = await renderDrawer(await ssrServer(t), segmentRow(), segmentSkill)
  const damageNodes = [
    ...[...html.matchAll(/data-seg-damage-part[^>]*>([^<]*)</g)].map(match => match[1]),
    ...[...html.matchAll(/data-seg-damage-total[^>]*>([^<]*)</g)].map(match => match[1]),
    ...[...html.matchAll(/data-seg-aggregate-total[^>]*>([^<]*)</g)].map(match => match[1]),
    ...[...html.matchAll(/data-seg-dmg[^>]*>([^<]*)</g)].map(match => match[1]),
    ...[...html.matchAll(/<p[^>]*>本行直伤 ([^<]*)<\/p>/g)].map(match => match[1]),
    ...[...html.matchAll(/<h3[^>]*>命中 1 · [^<]* · ([^<]*)<\/h3>/g)].map(match => match[1]),
  ]
  assert.ok(damageNodes.length >= 6, `应取到逐击/逐段/行直伤节点，实得 ${damageNodes.length}`)
  for (const text of damageNodes) assertIntegerText(text, text)
  assert.match(html, /本行直伤 45,871/)
  assert.match(html, /data-seg-aggregate-total[^>]*>45,871</)
  assert.match(html, /本段伤害 15,597/)
  assert.doesNotMatch(html, /45,871\.19|15,596\.87|30,274\.32/, '小数伤害不许出现在界面')
})

test('行检查器：「编辑技能帧表」入口对所有有 hits 的技能可用，且不依赖已有 segments', async t => {
  const server = await ssrServer(t)
  for (const [label, row, skill] of [
    ['只有 hits 的生产技能', plainRow(), plainSkill],
    ['带段表技能的既有入口', segmentRow(), segmentSkill],
  ]) {
    const html = await renderDrawer(server, row, skill)
    assert.match(html, /data-seg-frame-toggle[^>]*>编辑技能帧表<\/button>/, `${label} 必须出现帧表入口`)
    assert.match(html, /class="seg-frame-state" data-has-override="no"[^>]*>使用 data 原始帧表</)
  }
  // 静态判据：按钮的 v-if 只看 hits；不许被 segments / 覆盖状态门控（否则只有 4 条段表能用）。
  const source = readFileSync(new URL('../src/rotation/RowBreakdownDrawer.vue', import.meta.url), 'utf8')
  // 入口容器（含按钮与状态行）的条件只能是 hits 非空；不依赖 segments / 覆盖状态。
  assert.match(source, /<div v-if="skill\?\.hits\?\.length" class="seg-frame-entry">/, '入口容器条件必须是 hits 非空')
  const entry = source.match(/<div v-if="skill\?\.hits\?\.length" class="seg-frame-entry">[\s\S]*?<\/div>/)?.[0] ?? ''
  assert.match(entry, /data-seg-frame-toggle[^>]*>编辑技能帧表<\/button>/)
  assert.doesNotMatch(entry, /segments/, '入口不许依赖 skill.segments（否则只有 4 条段表能用）')
})

test('分析页 / DPS 排行 / 多轴对比共用同一取整口径；CSV 仍导出完整精度', async () => {
  const { formatDamage: analysisFormat } = await import('../src/analysis/axisAnalysis.js')
  assert.equal(analysisFormat, formatDamage, '分析页与总览共用同一个 formatDamage')
  assert.equal(formatTeamCompareCell({ practicalDamage: 1234.56 }, { key: 'practicalDamage', numeric: true }), '1,235')
  assert.equal(formatMatrixCell({ practicalDamage: 1234.56 }, { key: 'practicalDamage', numeric: true }), '1,235')
  const compareCsv = teamCompareCsv([{ rank: 1, teamName: '甲', practicalDamage: 1234.56 }])
  assert.match(compareCsv, /1234\.56/, 'CSV 必须写引擎原值（不许被显示层取整）')
  const matrixCsv = teamMatrixCsv([{ rank: 1, teamName: '甲', practicalDamage: 1234.56 }])
  assert.match(matrixCsv, /1234\.56/, 'CSV 必须写引擎原值（不许被显示层取整）')
})

test('显示面清单：这些组件 / 模块都走 format/damage.js，不再各自保留两位小数伤害格式器', () => {
  const files = [
    'src/rotation/RowBreakdownDrawer.vue', 'src/rotation/HitBreakdown.vue', 'src/rotation/SkillDamageSegments.vue',
    'src/rotation/SegmentHitMeta.vue', 'src/rotation/AxisRotationTable.vue', 'src/rotation/AxisRowCard.vue',
    'src/rotation/AxisPanelHeading.vue', 'src/rotation/AxisFollowUpCard.vue', 'src/rotation/AxisFollowUpRow.vue',
    'src/rotation/SpectroApplications.vue', 'src/rotation/useAxisRowDisplay.js', 'src/ranking/AxisRankingView.vue',
    'src/analysis/TeamMatrixChart.vue', 'src/analysis/teamCompareView.js', 'src/analysis/teamMatrixView.js',
    'src/calculation/MonsterQueueResult.vue',
  ]
  for (const file of files) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.match(source, /format\/damage\.js/, `${file} 必须引用统一伤害格式器`)
  }
  // 分析页经 axisAnalysis 的 re-export 走同一实现。
  const axis = readFileSync(new URL('../src/analysis/axisAnalysis.js', import.meta.url), 'utf8')
  assert.match(axis, /export \{ formatDamage \} from '\.\.\/format\/damage\.js'/)
})