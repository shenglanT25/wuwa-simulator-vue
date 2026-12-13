const lifecycleLabels = {
  candidate: '尚未确认触发', triggered: '已确认触发', active: '窗口生效中', consumed: '命中实际吃到',
  expired: '已到期', cleared: '已清除', overwritten: '已被覆盖',
}
const conditionLabels = { '霜渐效应': '染雪色', heal: '生漪', '生漪': '生漪' }
const zoneLabels = {
  atk: '攻击', dmg: '增伤', elem: '属性增伤', skill: '技能增伤', deep: '伤害加深',
  elemdeep: '属性伤害加深', skilldeep: '技能伤害加深', effectdeep: '效应伤害加深',
  def: '无视防御', defPct: '防御', res: '抗性', crit: '暴击率', cdm: '暴击伤害',
  mult: '倍率', multAdd: '倍率加成', final: '最终伤害', fixDmg: '固定伤害', fixAtk: '固定攻击',
  hpPct: '生命', resBoost: '资源倍率提升', utility: '状态', harm: '偏谐', er: '共鸣效率',
}
export const buffLifecycleLabel = state => lifecycleLabels[state] ?? '无法确认'
export const buffConditionLabel = name => conditionLabels[name] ?? name ?? '条件未记录'
export function buffContributionText(contribution, labels = {}) {
  if (!contribution || !Number.isFinite(Number(contribution.value))) return '贡献数值无法确认'
  const zone = contribution.zone
  const name = labels[zone] ?? zoneLabels[zone] ?? '乘区未记录'
  const value = Number(contribution.value)
  if (['fixDmg', 'fixAtk'].includes(zone)) return `${name} ${value >= 0 ? '+' : ''}${value.toFixed(2)}`
  if (['harm', 'er'].includes(zone)) return `${name} ${value >= 0 ? '+' : ''}${value.toFixed(2)}`
  return `${name} ${value >= 0 ? '+' : ''}${(value * 100).toFixed(2)}%`
}
