export function characterDamageByType(hits, member) {
  if (!member) return []
  const amounts = new Map()
  let total = 0
  for (const hit of hits) {
    if ((hit.chr !== member.key && hit.chr !== member.name) || !hit.dmg) continue
    // 沿用原版伤害构型的主类型，一条命中只归入一组。
    const type = hit.type || '未记录类型'
    amounts.set(type, (amounts.get(type) ?? 0) + hit.dmg)
    total += hit.dmg
  }
  return [...amounts].map(([type, damage]) => ({ type, damage, share: total ? damage / total : 0 }))
    .sort((a, b) => b.damage - a.damage)
}
