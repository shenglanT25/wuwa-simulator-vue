import { effectOwnersByIndex, resolveEffectAttribution } from './effectAttribution.js'

export function characterDamageByType(hits, member, effectDetails = [], effectOwners = []) {
  if (!member) return []
  const matches = value => value === member.key || value === member.name
  const amounts = new Map()
  let total = 0
  const add = (type, damage) => {
    if (!Number.isFinite(damage) || !damage) return
    amounts.set(type, (amounts.get(type) ?? 0) + damage)
    total += damage
  }
  for (const hit of hits) {
    if (!matches(hit.chr) || !hit.dmg) continue
    // 沿用原版伤害构型的主类型，一条命中只归入一组。
    add(hit.type || '未记录类型', hit.dmg)
  }
  const ownersByIndex = effectOwnersByIndex(effectOwners)
  effectDetails.forEach((effect, index) => {
    if (!effect || !(effect.dmg > 0)) return
    const ownerRecord = ownersByIndex.get(index) ?? effectOwners[index] ?? null
    const who = resolveEffectAttribution(effect, ownerRecord).owner
    if (!matches(who)) return
    add(effect.name || effect.effect || '异常效应', effect.dmg)
  })
  return [...amounts].map(([type, damage]) => ({ type, damage, share: total ? damage / total : 0 }))
    .sort((a, b) => b.damage - a.damage)
}
