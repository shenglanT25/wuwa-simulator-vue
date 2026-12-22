import { inAnalysisRange } from './analysisLedger.js'

export function selectAnalysisRange(startText, endText, fullRange) {
  const start = String(startText ?? '').trim() === '' ? fullRange.start : Number(startText)
  const end = String(endText ?? '').trim() === '' ? fullRange.end : Number(endText)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < fullRange.start || end > fullRange.end || start > end) return null
  return { start, end }
}

export function timelineStepLanes(steps, range) {
  const lanes = new Map(), moments = new Map()
  for (const step of steps) {
    if (!inAnalysisRange(step.t, range)) continue
    if (!moments.has(step.t)) moments.set(step.t, [])
    moments.get(step.t).push(step)
    if (!lanes.has(step.actor)) lanes.set(step.actor, { actor: step.actor, name: step.actorName, marks: new Map() })
    const lane = lanes.get(step.actor)
    if (!lane.marks.has(step.t)) lane.marks.set(step.t, { t: step.t, items: moments.get(step.t), own: [] })
    lane.marks.get(step.t).own.push(step)
  }
  return [...lanes.values()].map(lane => ({ ...lane, marks: [...lane.marks.values()] }))
}

export function timelineDamageLane(records, range, mode, filter) {
  const timed = records.filter(record => inAnalysisRange(record.t, range) && Number.isFinite(record.damage)
    && (filter === 'all' || (filter === 'direct' && record.kind === 'hit')
      || (filter === 'derived' && ['auto', 'attach', 'derived'].includes(record.kind))
      || (filter === 'effect' && record.kind === 'effect')))
  if (mode === 'hit') return { mode, items: timed, max: timed.reduce((max, item) => Math.max(max, Math.abs(item.damage)), 1) }
  const seconds = new Map()
  for (const record of timed) {
    const second = Math.floor(record.t)
    if (!seconds.has(second)) seconds.set(second, { key: `second:${second}`, kind: 'second', second,
      t: Math.max(second, range.start), end: Math.min(second + 1, range.end), damage: 0, items: [], parts: new Map() })
    const item = seconds.get(second)
    item.items.push(record)
    item.damage += record.damage
    const key = record.actor ?? (record.kind === 'effect' ? 'effect' : null)
    const part = item.parts.get(key) ?? { key, damage: 0 }
    part.damage += record.damage
    item.parts.set(key, part)
  }
  const items = [...seconds.values()].map(item => ({ ...item, parts: [...item.parts.values()] }))
  return { mode, items, max: items.reduce((max, item) => Math.max(max, Math.abs(item.damage)), 1) }
}
