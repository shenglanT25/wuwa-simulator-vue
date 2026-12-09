import { selectShaoguangLedger } from './shaoguangLedger.js'

const fields = [
  ['atk', '基础属性'], ['mult', '技能倍率（%）'], ['fixDmg', '固定伤害项'],
  ['dmgMult', '增伤系数'], ['deepMult', '加深系数'], ['vulnMult', '易伤系数'],
  ['critExp', '暴击系数'], ['critRate', '暴击率'], ['defF', '防御系数'], ['resF', '抗性系数'],
  ['redF', '减伤系数'], ['finalMult', '最终伤害系数'], ['oneHit', '单次伤害'], ['times', '次数'],
  ['er', '共鸣效率'],
]

export function selectHitFactors(hit) {
  return fields.flatMap(([key, label]) => Number.isFinite(hit.detail?.[key])
    ? [{ key, label, value: hit.detail[key] }] : [])
}

export function selectRowBreakdown(result, index) {
  const row = result?.rows[index]
  if (!row) return null
  // 使用原版逐击快照，零值照常展示，未提供的乘区不补值。
  const hits = row.hitIndexes.map(hitIndex => {
    const hit = result.hits[hitIndex]
    return {
      ...hit,
      factors: selectHitFactors(hit),
    }
  })
  // 阶段 4/审查四轮的收尾与段计划结果写在**动作起点行**；段行与动作起点行都要带出来，便于逐段显示。
  // ★ 审查四轮（必修）：白名单必须含 `segEmpty / subsetSegs / truncatedSegs / castSegs`，
  //   且 `{...hit, ...castEnd}` 要铺给**动作起点行**（`segEmpty`/`subsetSegs` 的宿主是它）——
  //   旧写法只铺段行、且只有 5 个字段 ⇒ `data-seg-empty` / `data-seg-subset` 永不渲染、`castSegs` 为 undefined。
  const CAST_FIELDS = ['plannedEndFrame', 'actualEndFrame', 'endedEarly', 'segDropped', 'switchPolicy',
    'segEmpty', 'subsetSegs', 'truncatedSegs', 'castSegs']
  const action = hits.find(hit => hit.segAction)
  const castEnd = action ? Object.fromEntries(CAST_FIELDS
    .filter(key => action[key] !== undefined).map(key => [key, action[key]])) : null
  return {
    ...row,
    spectroApplications: (result.spectroApplications ?? []).filter(event => event.rowIndex === index),
    blaze: row.hitIndexes.map(i => result.hits[i].blaze).filter(Boolean),
    shaoguang: selectShaoguangLedger(result, row.hitIndexes.find(i => result.hits[i].shgSpend)),
    hits: hits.map(hit => (hit.segAction || Number.isInteger(hit.segmentIndex)) && castEnd ? { ...hit, ...castEnd } : hit),
  }
}

/**
 * 段模式伤害汇总（行检查器用）：`段1伤害 X + 段2伤害 Y = 本行总直伤 Z`。
 * 判据 = 这一行真的有段账本（`segmentIndex` 为整数），**旧聚合模式返回 null**（不改原显示）。
 * `direct` 取行自带的总直伤（轴主表显示的就是它，不拆）；段合计与它同源同序，正常情况下逐位相等。
 */
export function selectSegmentDamageSummary(row) {
  const hits = Array.isArray(row?.hits) ? row.hits : []
  const segments = hits
    .filter(hit => Number.isInteger(hit?.segmentIndex) && Number.isFinite(hit.dmg))
    .sort((left, right) => left.segmentIndex - right.segmentIndex)
  if (!segments.length) return null
  const parts = segments.map(hit => ({ index: hit.segmentIndex, label: `段${hit.segmentIndex + 1}伤害`, dmg: hit.dmg }))
  const total = parts.reduce((sum, part) => sum + part.dmg, 0)
  return {
    parts,
    total,
    direct: Number.isFinite(row?.direct) ? row.direct : total,
    castSegs: Number.isInteger(hits[0]?.castSegs) ? hits[0].castSegs : parts.length,
    // 空计划（一段都没打）没有段行 ⇒ 这里返回 null；「0 伤」由段标签自己说。
    skipped: Number.isInteger(hits[0]?.castSegs) ? Math.max(0, hits[0].castSegs - parts.length) : 0,
  }
}
