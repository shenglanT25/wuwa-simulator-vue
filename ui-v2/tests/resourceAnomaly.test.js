import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { getRowSettings, parseRowOverrides, normalizeResourceStateOverridesInput, simulateAxis } from '../src/engine/bridge.js'
import {
  anomalyBarText, anomalyKindLabel, anomalySummary, blockingAnomalies, fixDraftMap, fixOptions,
  noteAnomalies, withFix,
} from '../src/rotation/resourceAnomaly.js'
import { rowStatusBadges } from '../src/rotation/axisRowBadges.js'
import { resourceAnomalySource } from '../build/resourceAnomalySource.js'

// ★ resource-anomaly-consumption（2026-12-11）：统一资源异常与消耗口径。
//   口径四类：已知生成（自动扣、不标异常）｜未知生成（消耗方/被动方按「已知量够不够」分阻塞与非阻塞）｜
//   混合来源（按来源记 known/unknown，不整资源一刀切）｜跨角色/非来源行归因。
//   全部打在**生产件**上：ui-v2 构建旁路的唯一判定（resourceAnomalySource）+ rowSettings/parseRowOverrides
//   + 三个组件 SSR；不复刻副本。

const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })
const axis = (team, rows, extra) => ({ version: 1, team, rows, ...(extra ?? {}) })
const LBK = { main: '丽贝卡', sub1: '千咲', sub2: '守岸人' }
const QX = { main: '布兰特', sub1: '守岸人', sub2: '穗穗' }
const QX_OWNER = { main: '千咲', sub1: '守岸人', sub2: '穗穗' }
const KTX = { main: '卡提希娅', sub1: '千咲', sub2: '守岸人' }
const FX = { main: '绯雪', sub1: '洛瑟菈', sub2: '穗穗' }
const byRes = (data, rid) => (data?.items ?? []).filter(item => item.rid === rid)
// ★ resource-anomaly-owner-filter（2026-12-12）：合成数据的直测口 ——
//   把**生产判定源码**（`build/resourceAnomalySource.js` 的 string）原样求值，只换 `window.DATA_STATES`，
//   用来测「生产数据里暂时没有这个形状」的分支（点名技能的跨角色来源）。不复制判定逻辑。
function raScanHarness(states) {
  const win = { DATA_STATES: states, DATA_SKILLS_DB: {} }
  // eslint-disable-next-line no-new-func
  return new Function('window', `${resourceAnomalySource}; return { resAnomalyScan: resAnomalyScan };`)(win)
}

test('已知生成：消耗方按当前实际资源自动扣，不标异常（长离离火 / 赞妮焰光）', () => {
  // 长离：a11 +1 / r1 +4 都是原文明确数值 ⇒ 生成行不是「生成未知」，消耗方也不该有异常
  const li = simulateAxis(axis({ main: '长离', sub1: '千咲', sub2: '守岸人' },
    [row(1, '长离', 'a11'), row(2, '长离', 'r1'), row(7, '长离', 'z21')]))
  assert.deepEqual(byRes(li.resourceAnomalies, 'lihuo'), [])
  assert.equal(Object.values(li.resourceAnomalies.genRows).flat().some(item => item.rid === 'lihuo'), false,
    '已知生成的资源不进「生成量未知」标签')
  // 赞妮：焰光满值 100 起手（满值 = 用户初始值，不双算）；z13 的 take:min(40,res.yan) 仍按**当前实际资源**扣
  const zf = simulateAxis(axis({ main: '赞妮', sub1: '千咲', sub2: '守岸人' },
    [row(1, '赞妮', 'a01'), row(2, '赞妮', 'z13')]))
  assert.deepEqual(byRes(zf.resourceAnomalies, 'yan'), [])
  const yan = zf.resourceStateLedger.map(rec => rec.after?.['赞妮']?.yan)
  assert.ok(yan.every(value => value <= 150), '焰光不超过上限')
})

test('未知生成：生成行标「生成量未知」，消耗全部 ⇒ 只要有未知来源就阻塞', () => {
  const result = simulateAxis(axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')]))
  const gen = result.resourceAnomalies.genRows[0]
  assert.ok(gen.some(item => item.rid === '喝彩' && item.unknown === true), '第 1 步标生成量未知')
  const item = byRes(result.resourceAnomalies, '喝彩')[0]
  assert.equal(item.kind, 'consumeAll')
  assert.equal(item.blocking, true)
  assert.equal(item.resolved, false)
  assert.equal(item.fullAmount, 100, '整池倍率给的是「全部」= 资源上限')
  assert.equal(item.srcRowIndex, 0, '来源行 = 真的发生生成的那一行')
  assert.equal(item.srcSkill, 'a01')
  assert.equal(anomalyKindLabel('consumeAll'), '消耗方（消耗全部）')
  // 轴级输入填了数 ⇒ 本轴不再是未知生成
  const filled = simulateAxis(axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')], { axisInputs: { bltHcGain: 5 } }))
  assert.deepEqual(byRes(filled.resourceAnomalies, '喝彩'), [])
  assert.equal(filled.resourceAnomalies.genRows[0].find(entry => entry.rid === '喝彩').unknown, false)
})

test('混合来源·固定消耗：已知量够 ⇒ 自动扣 + 非阻塞提示；不够 ⇒ 阻塞并给三个选择', () => {
  // ★ suisui-energy-formula（2026-12-12）：原臂用绯雪【寒意】——**这批之后寒意全已知**
  //   （s11 也改 163.54/4.7306，轴级 fxHyHit 已删、gen unknown→known ⇒ 全资源不再进异常扫描）。
  //   改判「混合来源」仍活着的那条：露帕【狼焰】（一条已知来源 + 两条轴级未知来源，固定消耗 min(50, res.狼焰)）。
  const LP = { main: '露帕', sub1: '千咲', sub2: '守岸人' }
  const enough = simulateAxis(axis(LP, [row(1, '露帕', 'z11')]))
  const ok = byRes(enough.resourceAnomalies, '狼焰')[0]
  assert.equal(ok.kind, 'consume')
  assert.equal(ok.cap, 50)
  assert.equal(ok.blocking, false, '已知量 100（满值起手）≥ 50 ⇒ 只留提示、不阻塞')
  assert.match(ok.note, /部分生成未知/)
  assert.equal(ok.resolved, true)
  assert.equal(noteAnomalies(enough.resourceAnomalies).length >= 1, true)
  // 显式 0 起手 ⇒ 已知量 0 < 50 ⇒ 阻塞
  const short = simulateAxis(axis(LP, [row(1, '露帕', 'z11', { lpFl: 0 })]))
  const block = byRes(short.resourceAnomalies, '狼焰')[0]
  assert.equal(block.blocking, true)
  assert.equal(block.knownAmount, 0)
  assert.deepEqual(fixOptions(block), { full: 50, known: 0 })
  assert.equal(blockingAnomalies(short.resourceAnomalies).length >= 1, true)
  // ★ 同一句口径的**反面**：绯雪【寒意】现在是「已知生成」⇒ 连非阻塞提示都不该有（已自动）
  const fxCalm = simulateAxis(axis(FX, [row(1, '绯雪', 'a21')]))
  assert.deepEqual(byRes(fxCalm.resourceAnomalies, 'hy'), [], '寒意已全已知：a21 扣 100 不再产生任何异常/提示')
})

test('三个选择：满消耗 / 手填总消耗 / 按已知量，写进 row.resourceFixes 且只影响本行', () => {
  const base = axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')])
  const none = simulateAxis(base)
  const full = simulateAxis(axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11', { resourceFixes: [{ res: '喝彩', mode: 'full' }] })]))
  const manual = simulateAxis(axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11', { resourceFixes: [{ res: '喝彩', mode: 'manual', amount: 30 }] })]))
  const known = simulateAxis(axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11', { resourceFixes: [{ res: '喝彩', mode: 'known' }] })]))
  // 满消耗 = 把池子顶到上限，与默认（init 100 已满）同数；手填 30 ⇒ **只消耗 30**（喝彩不是倍率池，
  //   所以这里看台账的 delta 而不是总伤；「手填更少 ⇒ 池子更少」由 ④ 的 fixedSkipped 与下面 delta 守）
  assert.equal(full.total, none.total)
  assert.deepEqual(manual.resourceStateLedger[1].delta['布兰特']['喝彩'], -30, '手填 30 ⇒ 只吃 30')
  assert.deepEqual(full.resourceStateLedger[1].delta['布兰特']['喝彩'], -100, '满消耗 ⇒ 清空整池')
  assert.equal(known.total, none.total, '按已知量 = 不改状态，即默认那一跑')
  assert.deepEqual(full.resourceStateLedger[1].fixedBefore, ['喝彩:full'])
  assert.deepEqual(manual.resourceStateLedger[1].delta['布兰特']['喝彩'], -30)
  for (const result of [full, manual, known]) {
    const item = byRes(result.resourceAnomalies, '喝彩')[0]
    assert.equal(item.blocking, false)
    assert.equal(item.resolved, true)
  }
  assert.equal(byRes(known.resourceAnomalies, '喝彩')[0].fixed.mode, 'known')
})

test('不选 ⇒ 异常保留；一次确认只解决当前事件，后续未知生成再次异常', () => {
  const rows = [row(1, '丽贝卡', 'a01'), row(2, '丽贝卡', 'z31'),
    row(3, '丽贝卡', 'a01'), row(4, '丽贝卡', 'z31')]
  const result = simulateAxis(axis(LBK, rows))
  const items = byRes(result.resourceAnomalies, 'kr')
  assert.equal(items.length, 2, '两次消耗事件各一条')
  assert.deepEqual(items.map(item => [item.rowIndex, item.resolved]), [[1, false], [3, false]])
  // 只处置第一条
  const fixed = simulateAxis(axis(LBK, [rows[0], { ...rows[1], resourceFixes: [{ res: 'kr', mode: 'full' }] }, rows[2], rows[3]]))
  const after = byRes(fixed.resourceAnomalies, 'kr')
  assert.deepEqual(after.map(item => [item.rowIndex, item.resolved]), [[1, true], [3, false]])
  assert.equal(after[0].fixed.mode, 'full')
  assert.equal(after[1].blocking, true)
  assert.equal(anomalyBarText(fixed.resourceAnomalies).includes('待处置'), true)
})

test('阈值被动：已知量已达阈值自动触发；未达才阻塞（卡提希娅 C1 决意）', () => {
  // 链 0：C1 规则不生效 ⇒ 决意只剩「轴末仍未消费」的被动提示（挂最底行）
  const zero = simulateAxis(axis(KTX, [row(1, '卡提希娅', 'a11')]))
  const sticky = byRes(zero.resourceAnomalies, '决意')[0]
  assert.equal(sticky.sticky, true)
  assert.equal(sticky.rowIndex, 0, '挂在最底行')
  assert.equal(sticky.blocking, true)
  // 链 1：C1 每 30 点 1 层 ⇒ 120 点足够 ⇒ 读到 4 层并清零，自动处理
  const c1 = simulateAxis(axis(KTX, [row(1, '卡提希娅', 'a11', { chain: 1 })], { cardChain: { key: '卡提希娅', value: 1 } }))
  const item = byRes(c1.resourceAnomalies, '决意')[0]
  assert.ok(item, '链 1 的阈值读者要有一条记录')
  assert.equal(item.knownAmount >= 120, true)
  assert.match(`${item.note}${item.kind}`, /阈值|passive/)
})

test('线性被动：已知部分自动计入、未知部分可逐次固定', () => {
  // 漂泊者-导电 霆怒：临界共鸣期间每秒消耗 10% 上限（线性扣费），另有未知来源 wdTnHit
  const tp = simulateAxis(axis({ main: '漂泊者-导电', sub1: '千咲', sub2: '守岸人' }, [row(1, '漂泊者-导电', 'e21'), row(2, '漂泊者-导电', 'e22')]))
  const items = byRes(tp.resourceAnomalies, 'tn')
  for (const item of items) {
    assert.equal(item.blocking, false, '线性读者的已知部分自动计入 ⇒ 不阻塞')
    assert.equal(item.canPin, true, '未知部分可固定当前值')
  }
  assert.equal(anomalyKindLabel('linear'), '被动方（线性）')
})

test('按实际写入量：溢出/上限只按引擎真正写进去的量算（弗洛洛余响 24 层）', () => {
  const ys = simulateAxis(axis({ main: '弗洛洛', sub1: '千咲', sub2: '守岸人' },
    [row(1, '弗洛洛', 'a11'), row(2, '弗洛洛', 'a21'), row(3, '弗洛洛', 'e11')]))
  const values = ys.resourceStateLedger.map(rec => rec.after?.['弗洛洛']?.ys).filter(value => value != null)
  assert.ok(values.length > 0)
  assert.ok(values.every(value => value <= 24), `余响不得超过上限 24：${values.join(',')}`)
  assert.deepEqual(byRes(ys.resourceAnomalies, 'ys'), [], '已知生成 ⇒ 溢出按已知子规则算，不标异常')
})

test('越界与非法输入：手填超过可消耗量 / 非本行资源 / 坏方式一律拒绝', () => {
  const base = axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')])
  const saved = parseRowOverrides(base, 1, { resourceFixes: [{ res: '喝彩', mode: 'manual', amount: 30 }] })
  assert.deepEqual(saved.resourceFixes, [{ res: '喝彩', mode: 'manual', amount: 30 }])
  assert.throws(() => parseRowOverrides(base, 1, { resourceFixes: [{ res: '喝彩', mode: 'manual', amount: 101 }] }), /不得超过/)
  assert.throws(() => parseRowOverrides(base, 1, { resourceFixes: [{ res: '喝彩', mode: 'manual', amount: -1 }] }), /非负整数/)
  assert.throws(() => parseRowOverrides(base, 1, { resourceFixes: [{ res: '不存在', mode: 'full' }] }), /不是本行角色的未知生成资源/)
  assert.throws(() => parseRowOverrides(base, 1, { resourceFixes: [{ res: '喝彩', mode: 'x' }] }), /full（满消耗）/)
  // 空数组 = 删除键（回到「异常保留」）
  const cleared = parseRowOverrides(base, 1, { resourceFixes: [] })
  assert.equal(Object.hasOwn(cleared, 'resourceFixes'), false)
  // 导入归一化与保存同一套校验
  const normalized = normalizeResourceStateOverridesInput(
    axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11', { resourceFixes: [{ res: '喝彩', mode: 'full' }] })]))
  assert.deepEqual(normalized.rows[1].resourceFixes, [{ res: '喝彩', mode: 'full' }])
})

test('旧轴兼容：无 resourceFixes 时逐位不变，台账不写任何处置痕迹', () => {
  const rows = [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')]
  const plain = simulateAxis(axis(QX, rows))
  const stripped = simulateAxis(axis(QX, [{ ...rows[0] }, { ...rows[1], resourceFixes: undefined }]))
  assert.equal(plain.total, stripped.total)
  assert.deepEqual(plain.hits.map(hit => hit.dmg), stripped.hits.map(hit => hit.dmg))
  assert.deepEqual(plain.resourceStateLedger.map(rec => rec.fixedBefore), [[], []])
  assert.deepEqual(plain.resourceStateLedger.map(rec => rec.ignoredFixes), [[], []])
})

test('跨角色 / 非技能来源：归到发生那一行，不误标已知资源', () => {
  // 赞妮的焰光由队友的光噪转化（跨角色来源），但生成量原文明确 ⇒ 不该有异常，也不该串到别人身上
  const cross = simulateAxis(axis({ main: '赞妮', sub1: '菲比', sub2: '守岸人' },
    [row(1, '菲比', 'z21'), row(2, '赞妮', 'z13')]))
  assert.deepEqual(byRes(cross.resourceAnomalies, 'yan'), [])
  // 来源行归因：布兰特 a01 生成 → a11 消耗，来源行必须指向 a01
  const qx = simulateAxis(axis(QX, [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')]))
  const item = byRes(qx.resourceAnomalies, '喝彩')[0]
  assert.equal(item.srcRowIndex, 0)
  assert.equal(item.rowIndex, 1)
  assert.equal(anomalySummary(item).includes('喝彩'), true)
})

test('行检查器 settings：只按行号切同一份判定（不各写一套）', () => {
  const rows = [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')]
  const result = simulateAxis(axis(QX, rows))
  const first = getRowSettings(axis(QX, rows), 0, result)
  const second = getRowSettings(axis(QX, rows), 1, result)
  assert.deepEqual(first.resourceAnomalies, [])
  assert.equal(first.resourceGenRows.some(item => item.rid === '喝彩'), true)
  assert.equal(second.resourceAnomalies.length, 1)
  assert.equal(second.resourceAnomalies[0].rid, '喝彩')
  // ★ dmg-r5-form-c（2026-12-12）：【命弦·本流】的「随时间持续获得」是**无技能上下文**的来源
  //   （`on:"hit"` + `anyChr`、无 `when` ⇒ 声明侧 genSkills 记 `*`）。
  // ★ resource-anomaly-owner-filter（2026-12-12）：主库这条历史用例保留布兰特轴；
  //   千咲不在本轴出现的角色集合里 ⇒ 她的通配来源不再贴到布兰特行。
  assert.deepEqual(second.resourceGenRows.map(item => item.rid), [])
})

// ★ resource-anomaly-owner-filter（2026-12-12）：**资源异常不许串台**。
//   现象（Wu 2026-12-12）：队伍 绯雪/洛瑟菈/穗穗 时，穗穗的延奏行显示「本行生成【命弦·本流】」—— 那是**千咲**的资源。
//   根因两处：① `_raAll()` 是**全库声明表**（60 角色，不分队伍），`resAnomalyScan` 直接拿它扫本轴；
//              ② 声明侧把「anyChr 且无 when 的未知 gain」记成 `genSkills:['*']`/`genAnyChr:true`
//                 ⇒ 通配符匹配任意角色的任意行。
//   判据四条：off-team 不显示 / 同队不串队友 / 本人行仍显示 / 明确指出技能的跨角色来源仍归到发生那一行。
test('owner-filter：不在队伍里的角色资源不贴任何行（绯雪/洛瑟菈/穗穗 的延奏行）', () => {
  // 千咲不在队里 ⇒ 她的【命弦·本流】不该在任何行出现（这正是报告里的现象）
  const rows = [row(1, '绯雪', 'a21'), row(2, '穗穗', 'r21'), row(3, '洛瑟菈', 'r21')]
  const result = simulateAxis(axis(FX, rows))
  assert.deepEqual(result.resourceAnomalies.genRows, {}, '不在队里的角色不许往任何行贴生成归因')
  assert.deepEqual(result.resourceAnomalies.items, [])
  assert.equal((result.resourceAnomalies.genRows ?? {})[1], undefined, '穗穗延奏行不得显示千咲的资源')
})

test('owner-filter：同队也不串到队友行；通配来源只贴所有者本人行', () => {
  // 千咲在队（QX_OWNER）+ 穗穗也在队：穗穗那一行不许出现【命弦·本流】，千咲自己的两行照旧显示。
  // 主库 qx-energy-formula 后【锯环残响】已是已知生成，不再进未知生成归因 ⇒ 只断言【命弦·本流】。
  const mixed = simulateAxis(axis(QX_OWNER, [row(1, '千咲', 'a01'), row(9, '穗穗', 'r21')]))
  assert.deepEqual((mixed.resourceAnomalies.genRows ?? {})[0].map(item => item.rid), ['命弦本流'],
    '所有者本人行仍显示自己的通配来源')
  assert.equal((mixed.resourceAnomalies.genRows ?? {})[1], undefined, '队友行不贴别人的通配来源')
  // 千咲自己的两行（a01 / r21）都算「本人行」⇒ 都显示（r21 只剩通配来源）
  const own = simulateAxis(axis(QX_OWNER, [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]))
  assert.deepEqual(own.resourceAnomalies.genRows[0].map(item => item.rid), ['命弦本流'])
  assert.deepEqual(own.resourceAnomalies.genRows[1].map(item => item.rid), ['命弦本流'])
})

test('owner-filter：明确指出技能的跨角色来源仍归到「发生那一行」', () => {
  // 生产数据里没有「anyChr + 点名技能 + 未知 gain」的资源 ⇒ 用同一份**生产判定源码**做合成数据直测
  // （判定函数原样求值，不复制副本）：声明者 甲，来源规则 anyChr 且点名声骸技能 x1（乙施放）。
  const { resAnomalyScan } = raScanHarness({
    甲: {
      res: { r: { label: '测试资源', max: 10, gen: 'unknown', genWhy: '合成：点名技能的跨角色未知来源' } },
      rules: [{ on: 'hit', phase: 'pre', anyChr: true, when: { skills: ['x1'] }, gain: { r: "axisVal('probeGain')" } }],
    },
  })
  const ledger = [
    { rowIndex: 1, t: 2, chrName: '乙', skill: 'x1', before: { 甲: { r: 3 } }, delta: { 甲: { r: 1 } } },
    { rowIndex: 2, t: 3, chrName: '乙', skill: 'x2', before: { 甲: { r: 4 } }, delta: { 甲: { r: 0 } } },
  ]
  const rows = [row(1, '甲', 'a01'), row(2, '乙', 'x1'), row(3, '乙', 'x2')]
  const scan = resAnomalyScan(rows, ledger, {})
  assert.deepEqual((scan.genRows[1] ?? []).map(item => item.rid), ['r'], '乙那一行（施放 x1）要保留生成归因')
  assert.equal(scan.genRows[2], undefined, '乙的 x2 不在点名技能里 ⇒ 不贴')
  assert.equal(scan.genRows[0], undefined, '没有生成记录的行不贴（通配不会把 owner 的行也点亮）')
})

test('owner-filter：通配来源（anyChr + 无 when）在合成数据上也只贴本人行', () => {
  const { resAnomalyScan } = raScanHarness({
    甲: {
      res: { r: { label: '时间驱动', max: 10, gen: 'unknown', genWhy: '合成：随时间持续获得' } },
      rules: [{ on: 'hit', phase: 'pre', anyChr: true, gain: { r: "axisVal('probePerSec')" } }],
    },
  })
  const ledger = [
    { rowIndex: 0, t: 1, chrName: '乙', skill: 'x1', before: { 甲: { r: 1 } }, delta: { 甲: { r: 1 } } },
    { rowIndex: 1, t: 2, chrName: '甲', skill: 'a01', before: { 甲: { r: 2 } }, delta: { 甲: { r: 1 } } },
  ]
  const rows = [row(1, '甲', 'a01'), row(2, '乙', 'x1')]
  const scan = resAnomalyScan(rows, ledger, {})
  assert.equal(scan.genRows[0], undefined, '队友（乙）的行不贴通配来源')
  assert.deepEqual((scan.genRows[1] ?? []).map(item => item.rid), ['r'], '所有者本人行仍显示')
})

test('轴行状态徽章：未处置标「资源异常」，生成量未知的行标「生成未知」', () => {
  const rows = [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')]
  const result = simulateAxis(axis(QX, rows))
  const gen = result.resourceAnomalies.genRows[0]
  const anomaly = result.resourceAnomalies.byRow[1]
  assert.equal(rowStatusBadges(rows[0], 0, { items: [], gen }).includes('生成未知'), true)
  assert.equal(rowStatusBadges(rows[1], 0, { items: anomaly, gen: [] }).includes('资源异常'), true)
  // 处置后徽章消失
  const fixed = simulateAxis(axis(QX, [rows[0], { ...rows[1], resourceFixes: [{ res: '喝彩', mode: 'full' }] }]))
  assert.equal(rowStatusBadges(rows[1], 0, { items: fixed.resourceAnomalies.byRow[1], gen: [] }).includes('资源异常'), false)
})

test('组件：行检查器三个选择可提交、事件条列阻塞项并能定位', async t => {
  const server = await componentServer(t)
  const rows = [row(1, '布兰特', 'a01'), row(2, '布兰特', 'a11')]
  const result = simulateAxis(axis(QX, rows))
  const settings = getRowSettings(axis(QX, rows), 1, result)

  const { default: Panel } = await server.ssrLoadModule('/src/rotation/RowResourceAnomaly.vue.test-client.js')
  const html = await renderToString(createSSRApp(Panel, { items: settings.resourceAnomalies, gen: [], fixes: null, apply: () => '' }))
  assert.match(html, /data-resource-anomaly/)
  assert.match(html, /① 满消耗（消耗 100）/)
  assert.match(html, /③ 按已知量消耗（100）/)
  assert.match(html, /data-anomaly-amount/)

  let submitted = null
  const find = mountComponent(t, Panel, { items: settings.resourceAnomalies, gen: [], fixes: null,
    apply: patch => { submitted = patch; return '' } })
  const full = find(node => node.props['data-anomaly-fix'] === 'full')
  assert.ok(full)
  full.props.onClick()
  // 确认带事件指纹（sig）：上游生成/消耗一变，旧确认自动失效
  assert.equal(submitted.resourceFixes.length, 1)
  assert.deepEqual([submitted.resourceFixes[0].res, submitted.resourceFixes[0].mode], ['喝彩', 'full'])
  assert.match(String(submitted.resourceFixes[0].sig), /^a11\|/)

  const { default: Bar } = await server.ssrLoadModule('/src/rotation/ResourceAnomalyBar.vue.test-client.js')
  const barHtml = await renderToString(createSSRApp(Bar, { data: result.resourceAnomalies, names: new Map([['布兰特', '布兰特']]) }))
  assert.match(barHtml, /data-resource-anomaly-bar/)
  assert.match(barHtml, /资源异常 1 项待处置/)
  assert.match(barHtml, /第 2 步 · 布兰特【喝彩】/)
  assert.match(barHtml, /来源 第 1 步/)

  let located = null
  const barFind = mountComponent(t, Bar, { data: result.resourceAnomalies, names: new Map([['布兰特', '布兰特']]),
    onLocate: rowIndex => { located = rowIndex } })
  barFind(node => node.props['data-anomaly-row'] !== undefined).props.onClick()
  assert.equal(located, 1)
  barFind(node => node.props['data-anomaly-src'] !== undefined).props.onClick()
  assert.equal(located, 0)
})

test('纯选择器：处置草稿增删与文案', () => {
  assert.deepEqual(withFix(null, 'kr', { mode: 'full' }), [{ res: 'kr', mode: 'full' }])
  assert.deepEqual(withFix([{ res: 'kr', mode: 'full' }], 'kr', { mode: 'manual', amount: '60' }),
    [{ res: 'kr', mode: 'manual', amount: 60 }])
  assert.deepEqual(withFix([{ res: 'kr', mode: 'full' }], 'kr', null), [])
  assert.deepEqual(fixDraftMap([{ res: 'kr', mode: 'manual', amount: 60 }]), { kr: { mode: 'manual', amount: 60 } })
  assert.equal(anomalyBarText({ items: [], total: 0 }), '')
  assert.equal(anomalyBarText({ items: [{ blocking: false, resolved: true, note: 'x' }], total: 1 }), '部分生成未知 1 项（已自动处理）')
})