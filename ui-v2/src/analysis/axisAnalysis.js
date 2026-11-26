export function selectAnalysisEvents(result, names) {
  const hits = result.hits.map((hit, index) => ({
    key: `hit-${index}`, t: hit.t, damage: hit.dmg,
    label: `${names.get(hit.chr) ?? hit.chr} · ${hit.name || hit.sid}`,
    rowIndex: Number.isInteger(hit.rowIdx) && result.rows[hit.rowIdx]?.hitIndexes.includes(index) ? hit.rowIdx : null,
    hitIndex: index, buffIds: hit.buffIds ?? [], kind: 'hit',
  }))
  const effects = result.effectDetails.map((effect, index) => ({
    key: `effect-${index}`, t: effect.t, damage: effect.dmg,
    label: effect.name || '效应', rowIndex: null, buffIds: [], kind: 'effect',
  }))
  return [...hits, ...effects].sort((a, b) => a.t - b.t)
}

export function groupBySecond(events) {
  // 稀疏轴只列有记录的秒段，避免按空白秒数分配内存。
  const seconds = new Map()
  for (const event of events) {
    const second = Math.floor(event.t)
    if (!seconds.has(second)) seconds.set(second, { second, damage: 0, events: [] })
    const group = seconds.get(second)
    group.damage += event.damage
    group.events.push(event)
  }
  return [...seconds.values()]
}

export function selectBuffWindows(result) {
  return result.buffs.filter(buff => Number.isFinite(buff.start) && Number.isFinite(buff.end) && buff.start <= buff.end)
    .sort((a, b) => a.start - b.start)
}

export function analysisRange(result) {
  let start = 0, end = 0
  for (const point of [...result.cumulative, ...result.rows, ...result.effectDetails]) {
    if (!Number.isFinite(point.t)) continue
    start = Math.min(start, point.t)
    end = Math.max(end, point.t)
  }
  return { start, end }
}

export const formatDamage = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format
export const formatTime = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 }).format
