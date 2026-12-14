// 选择器只投影桥接快照，保留每条命中的原版顺序和轴行归属。
export function selectPresetOptions(catalog) {
  return catalog.presets.map(({ id, name, category, note }) => ({
    value: id, label: name, category: category || 'verified', note: note || '',
  }))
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
    shares: parts.map(part => ({ ...part, share: result.total ? part.damage / result.total : 0 })),
  }
}

export function selectRowResourceDeltas(result, rowIndex, sourceRow = {}) {
  const records = (result.resourceStateLedger ?? []).filter(record => record.rowIndex === rowIndex)
  const writes = records.flatMap(record => record.writes ?? []).filter(write => write && !write.internal)
  const groups = new Map()
  for (const write of writes) {
    if (!write.actor || !write.key || !Number.isFinite(write.before) || !Number.isFinite(write.after)) continue
    const key = `${write.actor}\u0000${write.key}`
    if (!groups.has(key)) groups.set(key, { actor: write.actor, key: write.key, label: write.label || write.key,
      before: write.before, after: write.after, writes: [] })
    const group = groups.get(key)
    group.after = write.after
    group.writes.push(write)
  }
  const overrides = sourceRow.resourceStateOverrides ?? {}
  const manualKeys = new Set([...Object.keys(overrides.before ?? {}), ...Object.keys(overrides.after ?? {})])
  const manualSpend = sourceRow.spend !== undefined && sourceRow.spend !== null && sourceRow.spend !== ''
  const manualBlaze = sourceRow.blazeBefore !== undefined && sourceRow.blazeBefore !== null && sourceRow.blazeBefore !== ''
  return [...groups.values()].flatMap(group => {
    if (/累计|本次.*消耗/.test(group.label)) return []
    const delta = group.after - group.before
    if (!Number.isFinite(delta) || Math.abs(delta) < 1e-9) return []
    const manual = group.writes.some(write => write.operation === 'manual') || manualKeys.has(group.key)
      || (manualSpend && ['yan', 'lastUse', 'spent', 'spentBlaze'].includes(group.key))
      || (manualBlaze && group.key === 'yan')
    const direction = delta > 0 ? 'gain' : 'consume'
    const mode = manual ? 'manual' : 'auto'
    const modeLabel = manual ? '手动' : '自动'
    const directionLabel = delta > 0 ? '增' : '减'
    const amount = Math.abs(delta)
    return [{ ...group, delta, amount, direction, mode, badge: `${modeLabel}${directionLabel} ${delta > 0 ? '+' : '-'}${Number(amount.toPrecision(10))}` }]
  }).sort((left, right) => left.actor.localeCompare(right.actor, 'zh-CN') || left.key.localeCompare(right.key, 'zh-CN'))
}

export function selectDamageRows(result, inputRows = []) {
  return result.rows.map(({ hitIndexes, ...row }, index) => ({
    ...row,
    hitCount: hitIndexes.length,
    resourceDeltas: selectRowResourceDeltas(result, index, inputRows[index] ?? {}),
  }))
}
