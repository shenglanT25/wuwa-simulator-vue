import { eventLabel, eventSummary } from '../rotation/axisEvent.js'
import { selectFollowUps } from '../rotation/followUps.js'
import { effectOwnersByIndex, resolveEffectAttribution } from './effectAttribution.js'

const number = value => Number.isFinite(value) ? value : null
const timeOrder = (a, b) => (a.t ?? Infinity) - (b.t ?? Infinity) || a.order - b.order
export const inAnalysisRange = (time, range) => Number.isFinite(time) && time >= range.start && time <= range.end

export function selectAnalysisLedger(snapshot, names = new Map()) {
  const { input, result, members } = snapshot
  const memberOf = value => members.find(member => member.key === value || member.name === value)
  const actorOf = value => memberOf(value)?.key ?? (value || null)
  const nameOf = value => memberOf(value)?.name ?? names.get(value) ?? (value || '归属未记录')
  const steps = result.rows.map((row, index) => {
    const order = row.rowIndex ?? index
    const member = memberOf(row.chr)
    return { key: `step:${order}`, kind: 'step', t: number(row.t), order, rowIndex: order,
      actor: actorOf(row.chr), actorName: nameOf(row.chr), name: row.event ? eventLabel(row) :
        (member?.skills?.find(skill => skill.id === row.skill)?.name || '技能未记录'),
      damage: number(row.direct), summary: row.event ? eventSummary(row) : input.rows?.[order]?.note, row,
      related: [] }
  })
  const stepsByRow = new Map(steps.map(step => [step.rowIndex, step]))
  const followUps = selectFollowUps(steps, result)
  const derived = new Map(followUps.items.map(item => [item.hit, item]))
  const seen = new WeakSet()
  const hits = result.hits.flatMap((hit, hitIndex) => {
    if (seen.has(hit)) return []
    seen.add(hit)
    const direct = stepsByRow.get(hit.rowIdx)?.row?.hitIndexes?.includes(hitIndex)
    const followUp = derived.get(hit)
    const kind = direct ? 'hit' : (followUp?.kind ?? 'derived')
    return [{ key: `hit:${hitIndex}`, kind, t: number(hit.t), order: hitIndex, hitIndex,
      rowIndex: direct ? hit.rowIdx : (followUp?.ownerRowIndex ?? null), actor: actorOf(hit.chr), actorName: nameOf(hit.chr),
      name: hit.name || '技能未记录', damage: number(hit.dmg), element: hit.elem || '属性未记录',
      type: [...new Set(hit.detail?.types?.length ? hit.detail.types : [hit.type].filter(Boolean))].join('／') || '类型未记录', hit }]
  })
  const effectOwners = effectOwnersByIndex(result.effectOwners ?? [])
  const effectSourceRow = (effect, attribution) => {
    const direct = effect.rowIndex ?? effect.rowIdx
    if (Number.isInteger(direct) && stepsByRow.has(direct)) return direct
    if (!attribution.by) return null
    const hit = (result.hits ?? []).find(item => item.t === effect.t && (
      item.chr === attribution.by || (actorOf(item.chr) && actorOf(item.chr) === actorOf(attribution.by))))
    return hit && Number.isInteger(hit.rowIdx) && stepsByRow.has(hit.rowIdx) ? hit.rowIdx : null
  }
  const effects = (result.effectDetails ?? []).flatMap((effect, index) => {
    if (!effect || typeof effect !== 'object' || seen.has(effect)) return []
    seen.add(effect)
    const ownerRecord = effectOwners.get(index) ?? result.effectOwners?.[index] ?? null
    const attribution = resolveEffectAttribution(effect, ownerRecord)
    const actor = attribution.owner ? actorOf(attribution.owner) : null
    const triggerActor = attribution.by ? actorOf(attribution.by) : null
    const rowIndex = effectSourceRow(effect, attribution)
    return [{ key: `effect:${index}`, kind: 'effect', t: number(effect.t), order: result.hits.length + index,
      rowIndex, actor: actor || null, actorName: attribution.owner ? nameOf(actor) : attribution.label,
      triggerBy: attribution.by, triggerName: attribution.by ? nameOf(triggerActor) : null,
      attribution, attributionLabel: attribution.label,
      name: effect.name || '效应未命名', damage: number(effect.dmg), element: effect.elem || '属性未记录', type: '异常效应', effect }]
  })
  const records = [...hits, ...effects].sort(timeOrder)
  for (const item of records) stepsByRow.get(item.rowIndex)?.related.push(item)
  const range = { start: 0, end: 0 }
  for (const { t } of [...steps, ...records]) if (t !== null) {
    range.start = Math.min(range.start, t)
    range.end = Math.max(range.end, t)
  }
  return { steps: steps.sort(timeOrder), stepsByRow, records, effects, range }
}

export function analysisCurve(records, engineTotal = null) {
  const points = []
  let total = 0, untimed = 0, magnitude = 0
  for (const item of records) {
    if (item.damage === null) continue
    magnitude += Math.abs(item.damage)
    if (item.t === null) { untimed += item.damage; continue }
    total += item.damage
    if (points.at(-1)?.t === item.t) points.at(-1).cum = total
    else points.push({ t: item.t, cum: total })
  }
  const diff = Number.isFinite(engineTotal) ? engineTotal - total - untimed : 0
  const tolerance = Number.EPSILON * Math.max(1, magnitude) * Math.max(8, records.length * 2)
  if (Math.abs(diff) > tolerance) return { points, untimed, unexplained: diff }
  if (points.length && Number.isFinite(engineTotal)) points.at(-1).cum = engineTotal - untimed
  return { points, untimed, unexplained: 0 }
}

export function sliceAnalysisCurve(points, range) {
  let baseline = 0
  for (const point of points) {
    if (point.t >= range.start) break
    baseline = point.cum
  }
  return { baseline, points: points.filter(point => inAnalysisRange(point.t, range)) }
}

export function damageDistribution(records, dimension) {
  const buckets = new Map()
  let total = 0
  for (const item of records) {
    if (item.damage === null) continue
    const skill = dimension === 'skill' && item.kind !== 'effect'
    const label = ({ actor: item.actorName, skill: skill ? `${item.actorName} · ${item.name}` : '异常效应',
      type: item.type, element: item.element })[dimension]
    const key = dimension === 'actor' ? (item.actor ?? '') : skill ? `${item.actor ?? ''}:${item.hit?.code || item.name}` : label
    const bucket = buckets.get(key) ?? { key, label, damage: 0, count: 0 }
    bucket.damage += item.damage
    bucket.count++
    total += item.damage
    buckets.set(key, bucket)
  }
  return { total, items: [...buckets.values()].sort((a, b) => b.damage - a.damage || a.label.localeCompare(b.label, 'zh-CN'))
    .map(item => ({ ...item, ratio: total ? item.damage / total : null })) }
}

export const analysisKindLabel = { step: '轴步', hit: '直接命中', auto: '派生命中', attach: '追加命中', derived: '未归属命中', effect: '异常效应' }
