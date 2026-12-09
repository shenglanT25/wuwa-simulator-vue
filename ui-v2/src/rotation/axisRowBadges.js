export const ROW_BADGE_FIELDS = Object.freeze([
  'mult', 'coopMult', 'times', 'res', 'spend', 'pre', 'flag', 'cond', 'skipBuffs', 'skipEffects',
  'skipUtility', 'buffStates', 'blazeBefore', 'blazeSpend', 'resourceOverrides', 'fields',
  'segPlan', 'switchPolicy',
])
export function withRowBadgeFields(row, source) {
  const fields = Object.fromEntries(ROW_BADGE_FIELDS.filter(field => Object.hasOwn(source, field)).map(field => [field, source[field]]))
  return { ...row, ...fields }
}
const hasValue = value => value !== undefined && value !== null && value !== ''
const positive = value => Number(value) > 0

// 只标记用户显式设置或引擎已归属的派生伤害；默认倍率/次数/资源不产生噪声。
export function rowStatusBadges(row, derivedCount = 0) {
  if (!row || row.event) return []
  const badges = []
  const fields = row.fields ?? {}
  if ((hasValue(row.mult) && row.mult !== '') || (hasValue(row.coopMult) && row.coopMult !== '') ||
    (hasValue(row.times) && Number(row.times) !== 1) || positive(row.pre) || row.flag ||
    (hasValue(row.cond) && Object.keys(row.cond).length)) badges.push('手改')
  if (positive(row.res) || hasValue(row.spend) || hasValue(row.blazeBefore) ||
    (hasValue(row.blazeSpend) && row.blazeSpend !== 'auto') ||
    (hasValue(row.resourceOverrides) && Object.keys(row.resourceOverrides).length) ||
    Object.values(fields).some(value => value !== undefined && value !== null && value !== '')) badges.push('资源')
  if (row.skipBuffs || row.skipEffects || row.skipUtility ||
    Object.values(row.buffStates ?? {}).some(value => value === 'off')) badges.push('关Buff')
  if (Number(derivedCount) > 0) badges.push('派生')
  return badges
}
