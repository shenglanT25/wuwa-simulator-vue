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
  return {
    ...row,
    spectroApplications: (result.spectroApplications ?? []).filter(event => event.rowIndex === index),
    blaze: row.hitIndexes.map(i => result.hits[i].blaze).filter(Boolean),
    shaoguang: selectShaoguangLedger(result, row.hitIndexes.find(i => result.hits[i].shgSpend)),
    hits: row.hitIndexes.map(hitIndex => {
      const hit = result.hits[hitIndex]
      return {
        ...hit,
        factors: selectHitFactors(hit),
      }
    }),
  }
}
