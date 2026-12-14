export const ROW_BADGE_FIELDS = Object.freeze([
  'mult', 'coopMult', 'times', 'res', 'spend', 'pre', 'flag', 'cond', 'skipBuffs', 'skipEffects',
  'skipUtility', 'buffStates', 'blazeBefore', 'blazeSpend', 'resourceOverrides', 'fields',
  'segPlan', 'switchPolicy',
])
export function explicitAxisStartFields(row, declarations = []) {
  return declarations.filter(field => hasValue(row[field.row]))
    .map(field => `${field.label}=${row[field.row]}`)
}

export function withRowBadgeFields(row, source, declarations) {
  const fields = Object.fromEntries(ROW_BADGE_FIELDS.filter(field => Object.hasOwn(source, field)).map(field => [field, source[field]]))
  return { ...row, ...fields, axisStartFields: explicitAxisStartFields(source, declarations) }
}
const hasValue = value => value !== undefined && value !== null && value !== ''
const positive = value => Number(value) > 0

// 只标记用户显式设置或引擎已归属的派生伤害；默认倍率/次数/资源不产生噪声。
// ★ resource-anomaly-consumption（2026-12-11）：`anomaly = { items, gen }` 来自唯一判定
//   （result.resourceAnomalies 的切片）——未处置的异常挂「资源异常」，生成量未知的行挂「生成未知」。
export function rowStatusBadges(row, derivedCount = 0, anomaly = null) {
  if (!row || row.event) return []
  const badges = []
  const fields = row.fields ?? {}
  if ((hasValue(row.mult) && row.mult !== '') || (hasValue(row.coopMult) && row.coopMult !== '') ||
    (hasValue(row.times) && Number(row.times) !== 1) || positive(row.pre) || row.flag ||
    (hasValue(row.cond) && Object.keys(row.cond).length)) badges.push('手改')
  if (positive(row.res) || hasValue(row.spend) || hasValue(row.blazeBefore) ||
    (hasValue(row.blazeSpend) && row.blazeSpend !== 'auto') ||
    Object.entries(row.resourceOverrides ?? {}).some(([key, value]) => !['before', 'spend'].includes(key) || hasValue(value)) ||
    Object.values(fields).some(value => value !== undefined && value !== null && value !== '')) badges.push('资源')
  if (row.axisStartFields?.length) badges.push('起手')
  if (hasValue(row.segPlan)) badges.push('段计划')
  else if (hasValue(row.switchPolicy)) badges.push('切人策略未启用')
  if (row.skipBuffs || row.skipEffects || row.skipUtility ||
    Object.values(row.buffStates ?? {}).some(value => value === 'off')) badges.push('关Buff')
  if (Number(derivedCount) > 0) badges.push('派生')
  // 资源异常：同一条资源这一行既生成又消耗时，异常优先（生成标签只是来源说明）
  if ((anomaly?.items ?? []).some(item => item.blocking && !item.resolved)) badges.push('资源异常')
  else if ((anomaly?.gen ?? []).some(item => item.unknown)) badges.push('生成未知')
  return badges
}
