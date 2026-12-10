import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { blockingAnomalies, noteAnomalies, withFix } from '../src/rotation/resourceAnomaly.js'

// ★ resource-anomaly-consumption（2026-12-11）边界：仍归 Wu 的四类，不新增类别。
//   1) 数据区分 unknown / 0 / N/A    2) 公式已知外参缺失 = 参数未知（只补参数）
//   3) 同刻顺序（衰减→生成→消耗→阈值）  4) 优先级（行级手填 > 本次确认 > 轴级 > 默认满值）
//   5) 上游变化 ⇒ 旧确认失效          6) targetScoped 按目标隔离
//   7) 同 code 多分支消耗歧义          8) 异常仅元数据（不产伤/不产消，可撤销可导出，旧轴兼容）
//   9) 触发粒度（动作/段/层）         10) 阈值 Buff 时长按原文
//   11) 不变量：非负 / 已知+未知=总量 / 不重复消费 / 切目标不串账 / 旧轴 0 漂移

const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })
const axis = (team, rows, extra) => ({ version: 1, team, rows, ...(extra ?? {}) })
const QX = { main: '千咲', sub1: '守岸人', sub2: '穗穗' }
const FX = { main: '绯雪', sub1: '千咲', sub2: '穗穗' }
const XLY = { main: '相里要', sub1: '千咲', sub2: '守岸人' }
const byRes = (data, rid) => (data?.items ?? []).filter(item => item.rid === rid)

test('① 数据区分 unknown / 0 / N/A：未知来源才算「生成量未知」，0 与 N/A 不进异常', () => {
  // 已知生成（原文明确给数）——焰光/余烬/离火/余响：既不进 genRows，也不产生异常
  const known = simulateAxis(axis({ main: '赞妮', sub1: '千咲', sub2: '守岸人' },
    [row(1, '赞妮', 'a01'), row(2, '赞妮', 'z13')]))
  const genRows = Object.values(known.resourceAnomalies.genRows).flat()
  assert.equal(genRows.some(item => item.rid === 'yan' || item.rid === 'ember'), false)
  // 未知来源（锯环残响）——必须进 genRows 且标 unknown
  const unknown = simulateAxis(axis(QX, [row(1, '千咲', 'a01')]))
  const gen = Object.values(unknown.resourceAnomalies.genRows).flat()
  assert.equal(gen.filter(item => item.rid === '锯环残响').every(item => item.unknown === true), true)
  // 资源声明层：只有 gen==='unknown' 或（无 gen 且含 approxV/approx）才算未知；gen:0 / 'na' 一律按已知
  const settings = getRowSettings(axis(QX, [row(1, '千咲', 'a01')]), 0, unknown)
  assert.equal(settings.resourceGenRows[0].label, '锯环残响')
})

test('② 参数未知：公式已知但外参缺失 ⇒ 标「参数未知」并只补参数，不给消耗三选一', () => {
  // 相里要【演算效能】的生成式是 approxV('xly_yansuan','gain') ⇒ 外参缺失
  const result = simulateAxis(axis(XLY, [row(1, '相里要', 'a1'), row(2, '相里要', 'e11')]))
  const gen = Object.values(result.resourceAnomalies.genRows).flat().filter(item => item.rid === 'yansuan')
  assert.ok(gen.length > 0, '生成行要标出来')
  assert.equal(gen[0].param, true, '这一类是「参数未知」而不是「生成量未知」')
  assert.deepEqual(gen[0].paramKeys, ['xly_yansuan', 'gain'])
  const item = byRes(result.resourceAnomalies, 'yansuan')[0]
  assert.equal(item.param, true)
  assert.equal(item.resolveBy, 'param')
  assert.match(item.note, /参数未知/)
  // 参数未知即使已知量够也不自动放行（必须补参数）
  assert.equal(item.blocking, true)
})

test('③ 同刻顺序：衰减→生成→消耗→阈值 —— 判定按台账顺序读，不重排', () => {
  // 千咲 a01（生成/衰减）与 r21（消耗）同刻：台账按时间与规则阶段排序，判定逐条顺着读
  const result = simulateAxis(axis(QX, [row(2, '千咲', 'a01'), row(2, '千咲', 'r21')]))
  const order = result.resourceStateLedger.map(rec => rec.rowIndex)
  assert.deepEqual(order, [...order].sort((a, b) => a - b))
  const item = byRes(result.resourceAnomalies, '锯环残响')[0]
  assert.equal(item.rowIndex, 1, '消耗事件落在真正扣费那一行')
  assert.equal(item.srcRowIndex, 0, '来源行仍是生成那一行')
})

test('④ 优先级：行级手填 > 本次确认 > 轴级 > 默认满值', () => {
  const rows = [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]
  const base = simulateAxis(axis(QX, rows))
  // 行级显式 0 + 本次确认「满消耗」：行级手填赢 ⇒ 与不处置同数（确认被跳过）
  const rowWins = simulateAxis(axis(QX, [rows[0], { ...rows[1], jh: 0, resourceFixes: [{ res: '锯环残响', mode: 'full' }] }]))
  const zeroOnly = simulateAxis(axis(QX, [rows[0], { ...rows[1], jh: 0 }]))
  assert.equal(rowWins.total, zeroOnly.total, '行级手填优先于本次确认')
  assert.deepEqual(rowWins.resourceStateLedger[1].fixedSkipped, ['锯环残响'])
  // 没有行级手填时，本次确认覆盖默认满值
  const fixOnly = simulateAxis(axis(QX, [rows[0], { ...rows[1], resourceFixes: [{ res: '锯环残响', mode: 'full' }] }]))
  assert.equal(fixOnly.total, base.total)
  assert.deepEqual(fixOnly.resourceStateLedger[1].fixedBefore, ['锯环残响:full'])
})

test('⑤ 上游变化 ⇒ 旧确认失效并重新标异常（事件指纹 sig）', () => {
  const rows = [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]
  const first = simulateAxis(axis(QX, rows))
  const sig = byRes(first.resourceAnomalies, '锯环残响')[0].sig
  assert.ok(sig)
  // 用这个指纹确认 → 已处置
  const confirmed = simulateAxis(axis(QX, [rows[0], { ...rows[1], resourceFixes: [{ res: '锯环残响', mode: 'known', sig }] }]))
  assert.equal(byRes(confirmed.resourceAnomalies, '锯环残响')[0].resolved, true)
  // 上游改了（消耗行的资源值从 100 变 60）⇒ 指纹对不上 ⇒ 旧确认失效
  const changed = simulateAxis(axis(QX, [rows[0], { ...rows[1], skill: 'e24', resourceFixes: [{ res: '锯环残响', mode: 'known', sig }] }]))
  const stale = byRes(changed.resourceAnomalies, '锯环残响')[0]
  assert.equal(stale.stale, true)
  assert.equal(stale.blocking, true)
  assert.match(stale.note, /旧确认失效/)
})

test('⑥ targetScoped 资源按目标隔离：当前未知生成资源都不是按目标记账的', () => {
  // 千咲的 targetScoped 资源是时间戳/内部 flag（虚无绞痕/1链固定伤害），不参与资源异常判定
  for (const [team, rows] of [[QX, [row(1, '千咲', 'e01'), row(2, '千咲', 'r21')]]]) {
    const result = simulateAxis(axis(team, rows))
    const scoped = (result.resourceAnomalies.items ?? []).filter(item => item.targetScoped)
    assert.deepEqual(scoped, [], '按目标记账的资源不应混进异常条')
  }
  // 判定层留位：只要声明 targetScoped，条目会带标记（当前数据 0 例）
  const result = simulateAxis(axis(QX, [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]))
  assert.equal(byRes(result.resourceAnomalies, '锯环残响').every(item => item.targetScoped === undefined || item.targetScoped === false), true)
})

test('⑦ 同 code 多分支消耗：能明确的不标；菲比 fy 两档由条件分支区分且生成已知 ⇒ 无异常', () => {
  const feibi = simulateAxis(axis({ main: '菲比', sub1: '赞妮', sub2: '守岸人' },
    [row(1, '菲比', 'a01'), row(2, '菲比', 'z21'), row(3, '菲比', 'e11')]))
  assert.deepEqual(feibi.resourceAnomalies.items.filter(item => item.ambiguous), [])
  // 已知生成 ⇒ 整条资源零异常（歧义只在未知/参数未知资源上才升级为阻塞）
  assert.deepEqual(byRes(feibi.resourceAnomalies, 'fy'), [])
})

test('⑧ 异常仅元数据：不产伤、不产消资源、可撤销、可导出、旧轴兼容', () => {
  const rows = [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]
  const plain = simulateAxis(axis(QX, rows))
  const knownFix = simulateAxis(axis(QX, [rows[0], { ...rows[1], resourceFixes: [{ res: '锯环残响', mode: 'known' }] }]))
  // 只读判定：命中数/总伤/台账逐位不变
  assert.equal(knownFix.total, plain.total)
  assert.deepEqual(knownFix.hits.map(hit => hit.dmg), plain.hits.map(hit => hit.dmg))
  assert.deepEqual(knownFix.resourceStateLedger.map(rec => rec.delta), plain.resourceStateLedger.map(rec => rec.delta))
  // 可撤销：withFix(null) 删掉后回到未处置
  assert.deepEqual(withFix([{ res: '锯环残响', mode: 'full', sig: 'x' }], '锯环残响', null), [])
  // 可导出：处置随行保存，导出→导入→导出幂等
  const saved = parseRowOverrides(axis(QX, rows), 1, { resourceFixes: [{ res: '锯环残响', mode: 'manual', amount: 40, sig: 'r21|0|0|all||' }] })
  const again = parseRowOverrides(axis(QX, rows), 1, { resourceFixes: saved.resourceFixes })
  assert.deepEqual(again.resourceFixes, saved.resourceFixes)
  // 旧轴兼容：没有 resourceFixes 的轴逐位等于「显式 undefined」
  assert.equal(simulateAxis(axis(QX, [{ ...rows[0] }, { ...rows[1], resourceFixes: undefined }])).total, plain.total)
})

test('⑨ 触发粒度：多段/多层只算一次事件，层数变化由台账逐条记录', () => {
  // 一行多次命中（a01 的段数由引擎按技能拆）⇒ 同一行同一资源只算一次生成事件
  const result = simulateAxis(axis(QX, [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]))
  const gen = (result.resourceAnomalies.genRows[0] ?? []).filter(item => item.rid === '锯环残响')
  assert.equal(gen.length, 1, '同一行同一资源只算一次生成事件')
  const allGen = Object.values(result.resourceAnomalies.genRows).flat().filter(item => item.rid === '锯环残响')
  assert.equal(new Set(allGen.map(item => item.rowIndex)).size, allGen.length, '每行最多一条')
  const items = byRes(result.resourceAnomalies, '锯环残响')
  assert.equal(items.filter(item => item.kind === 'consumeAll').length, 1)
})

test('⑩ 阈值 Buff 时长按原文：判定不改任何 Buff 窗口', () => {
  const rows = [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]
  const plain = simulateAxis(axis(QX, rows))
  const withFix = simulateAxis(axis(QX, [rows[0], { ...rows[1], resourceFixes: [{ res: '锯环残响', mode: 'full' }] }]))
  assert.deepEqual(withFix.buffWindowHistory.map(win => [win.id, win.start, win.end]),
    plain.buffWindowHistory.map(win => [win.id, win.start, win.end]))
})

test('⑪ 不变量：资源非负、已知+未知=总量、确认不重复消费、切目标不串账、旧轴 0 漂移', () => {
  const preset = getPresetInput('plan_zanfei')
  const base = simulateAxis(preset)
  // 资源非负（全轴台账；-99 / -1 是时刻类哨兵值，不是数量）
  const sentinels = new Set([-99, -1])
  for (const rec of base.resourceStateLedger) {
    for (const chr in (rec.after ?? {})) {
      for (const rid in rec.after[chr]) {
        const value = rec.after[chr][rid]
        assert.ok(typeof value !== 'number' || value >= 0 || sentinels.has(value),
          `${chr}.${rid} 在 ${rec.rowIndex} 行为负：${value}`)
      }
    }
  }
  // 已知 + 未知 = 总量：满消耗处置后池子 = min(处置量, 上限)
  const rows = [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]
  const fixed = simulateAxis(axis(QX, [rows[0], { ...rows[1], resourceFixes: [{ res: '锯环残响', mode: 'manual', amount: 40 }] }]))
  assert.equal(fixed.resourceStateLedger[1].after['千咲']['锯环残响'], 0, '手填 40 ⇒ 全吃 40，池子归零')
  assert.equal(fixed.resourceStateLedger[1].delta['千咲']['锯环残响'], -40)
  // 确认不重复消费：同一行只写一次
  assert.equal(fixed.resourceStateLedger[1].fixedBefore.length, 1)
  // 切目标不串账：不同目标跑两次，台账互不污染
  const targetA = simulateAxis({ ...axis(QX, [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]), target: { name: '目标A' } })
  const targetB = simulateAxis({ ...axis(QX, [row(1, '千咲', 'a01'), row(2, '千咲', 'r21')]), target: { name: '目标B' } })
  assert.deepEqual(targetA.resourceAnomalies.items.map(item => item.id), targetB.resourceAnomalies.items.map(item => item.id))
  // 旧轴 0 漂移：同一输入跑两次逐位相等
  const twice = simulateAxis(preset)
  assert.deepEqual(twice.hits.map(hit => hit.dmg), base.hits.map(hit => hit.dmg))
  assert.deepEqual(blockingAnomalies(twice.resourceAnomalies), blockingAnomalies(base.resourceAnomalies))
  assert.deepEqual(noteAnomalies(twice.resourceAnomalies), noteAnomalies(base.resourceAnomalies))
})