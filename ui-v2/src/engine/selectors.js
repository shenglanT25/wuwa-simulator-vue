// 选择器只投影桥接快照，保留每条命中的原版顺序和轴行归属。
export function selectPresetOptions(catalog) {
  return catalog.presets.map(({ id, name }) => ({ value: id, label: name }))
}

export function selectSummary(result, members) {
  // 占比以总伤为分母，效应按原版独立账本显示。
  const byCharacter = new Map()
  for (const hit of result.hits) {
    const key = members.find(member => member.key === hit.chr || member.name === hit.chr)?.key ?? hit.chr
    byCharacter.set(key, (byCharacter.get(key) ?? 0) + hit.dmg)
  }
  const parts = members.map(({ key, name }) => ({ name, damage: byCharacter.get(key) ?? 0 }))
  const other = [...byCharacter].reduce((sum, [key, damage]) =>
    members.some(member => member.key === key) ? sum : sum + damage, 0)
  if (result.effect) parts.push({ name: '效应', damage: result.effect })
  if (other) parts.push({ name: '其他直伤', damage: other })
  return {
    dps: result.total / result.duration,
    shares: parts.map(({ name, damage }) => ({ name, share: result.total ? damage / result.total : 0 })),
  }
}

export function selectDamageRows(result) {
  return result.rows.map(({ hitIndexes, ...row }) => ({
    ...row,
    hitCount: hitIndexes.length,
  }))
}
