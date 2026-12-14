import { closeReasonLabel } from './resourceFlow.js'
import { formatSeconds } from './skillSegments.js'
import { buffDisplayName } from './buffDisplayText.js'
import { buffContributionText, buffTraceView, buffWindowView } from './buffEvidenceText.js'

const statusRank = { covered: 0, mixed: 1, unknown: 2, 'not-covered': 3 }
const statusLabels = { covered: '实际吃到', mixed: '部分命中吃到', unknown: '无法确认', 'not-covered': '未吃到' }
const sourceActor = (window, candidate, names) => names.get(window?.sourceChr) || names.get(candidate?.who)
  || window?.sourceChr || candidate?.who || '来源角色未记录'

function hitEvidence(hits) {
  const map = new Map()
  const ensure = (id, name) => {
    if (!id) return null
    if (!map.has(id)) map.set(id, { id, name: name || '名称未记录', covered: 0, notCovered: 0, unknown: 0, effect: false, contributions: new Map() })
    return map.get(id)
  }
  for (const hit of Array.isArray(hits) ? hits : []) {
    const perHit = new Map()
    for (const trace of hit?.buffTrace ?? []) {
      if (trace?.id) perHit.set(trace.id, { name: trace.name, contribution: trace.contribution, ...buffTraceView(trace) })
    }
    for (const id of hit?.effectBuffIds ?? []) perHit.set(id, { ...perHit.get(id), ...buffTraceView({ status: 'skill', effect: true }) })
    for (let index = 0; index < (hit?.buffIds?.length ?? 0); index++) {
      const id = hit.buffIds[index]
      if (id && !perHit.has(id)) perHit.set(id, { name: hit?.buffs?.[index], status: 'unknown' })
    }
    for (const [id, evidence] of perHit) {
      const item = ensure(id, evidence.name)
      if (!item) continue
      if (evidence.effect) item.effect = true
      if (evidence.contribution && Number.isFinite(Number(evidence.contribution.value))) {
        const key = `${evidence.contribution.zone}:${evidence.contribution.value}`
        if (!item.contributions.has(key)) item.contributions.set(key, evidence.contribution)
      }
      if (evidence.status === 'covered') item.covered++
      else if (evidence.status === 'not-covered') item.notCovered++
      else item.unknown++
    }
  }
  return map
}

function candidateMap(groups) {
  const map = new Map()
  for (const entries of Object.values(groups ?? {})) {
    for (const candidate of Array.isArray(entries) ? entries : []) if (candidate?.id) map.set(candidate.id, candidate)
  }
  return map
}

function relevantWindows(windows, rowIndex) {
  const map = new Map()
  for (const window of Array.isArray(windows) ? windows : []) {
    if (!window?.id) continue
    const own = window.sourceRowIdx === rowIndex
    const touched = (window.rowHits ?? []).some(hit => hit?.rowIdx === rowIndex)
    if (!own && !touched) continue
    const previous = map.get(window.id)
    if (!previous || (Number(window.start) || 0) >= (Number(previous.start) || 0)) map.set(window.id, window)
  }
  return map
}

function sourceOf(window, candidate, names) {
  const rowIndex = Number.isInteger(window?.sourceRowIdx) ? window.sourceRowIdx
    : Number.isInteger(candidate?.sourceRowIdx) ? candidate.sourceRowIdx : null
  const actor = sourceActor(window, candidate, names)
  const action = window?.sourceSkillName || candidate?.sourceLabel || '技能未记录'
  const sourceAction = action?.startsWith('第') ? action.replace(/^第\s*\d+\s*步\s*[^·]*·\s*/, '') : action
  const label = rowIndex == null ? (candidate?.sourceLabel || '来源未记录')
    : `第 ${rowIndex + 1} 步 · ${actor || '来源角色未记录'}${sourceAction ? ` · ${sourceAction}` : ''}`
  return { rowIndex, actor, action, label, key: rowIndex == null ? `unknown:${actor ?? ''}:${action ?? ''}` : `row:${rowIndex}` }
}

function windowOf(window) {
  if (!window) return { label: '窗口未记录', closeLabel: '关闭原因未记录', start: null, end: null }
  const start = Number.isFinite(window.start) ? window.start : null
  const sentinel = Number(window.end) >= 1000
  const end = window.end == null ? '常驻' : sentinel ? '常驻规则' : `${formatSeconds(window.end)} 秒`
  const label = `${start == null ? '起点未记录' : `${formatSeconds(start)} 秒`} → ${end}`
  const closeLabel = window.closedAt == null ? closeReasonLabel(window.closeReason)
    : `${closeReasonLabel(window.closeReason)} · ${formatSeconds(window.closedAt)} 秒`
  const view = buffWindowView(window)
  return { label, closeLabel, start, end: window.end ?? null, stateLabel: view.stateLabel }
}

/** 只构建 Buff 流向图；资源写入与资源快照不参与。 */
export function buildBuffFlowGraph({ row, hits = [], windows = [], groups = {}, states = {}, names = new Map(), zoneLabels = {}, skillName }) {
  const evidence = hitEvidence(hits)
  const candidates = candidateMap(groups)
  const windowMap = relevantWindows(windows, row?.rowIndex)
  const ids = new Set([...evidence.keys(), ...windowMap.keys(), ...candidates.keys()])
  const nodes = []
  for (const id of ids) {
    const candidate = candidates.get(id)
    const window = windowMap.get(id)
    const hit = evidence.get(id)
    if (hit && !hit.name) hit.name = candidate?.name || window?.name || '名称未记录'
    const total = hit ? hit.covered + hit.notCovered + hit.unknown : 0
    const relevantCandidate = candidate && (candidate.live || (candidate.status !== 'inactive'
      && (!Number.isInteger(candidate.sourceRowIdx) || candidate.sourceRowIdx <= row.rowIndex)))
    if (!hit && !window && !relevantCandidate) continue
    const status = hit?.covered ? (hit.notCovered || hit.unknown ? 'mixed' : 'covered')
      : hit?.notCovered ? (hit.unknown ? 'mixed' : 'not-covered') : 'unknown'
    const source = sourceOf(window, candidate, names)
    const actor = names.get(candidate?.who) || window?.sourceChr || '来源角色未记录'
    const name = buffDisplayName(hit?.name && hit.name !== '名称未记录' ? hit.name : candidate?.name || window?.name, zoneLabels)
    const contributionLabel = [...(hit?.contributions?.values() ?? [])]
      .map(contribution => buffContributionText(contribution, zoneLabels)).join('；')
    nodes.push({
      id, name,
      who: actor, zone: candidate?.zone && zoneLabels?.[candidate.zone] ? zoneLabels[candidate.zone] : '', effect: !!candidate?.effect,
      direct: !!candidate?.direct, canForceOn: candidate?.canForceOn !== false,
      status, statusLabel: statusLabels[status],
      hitLabel: total ? `${hit.covered}/${total} 击吃到` : '本次命中是否吃到：无法确认',
      source, window: windowOf(window), state: states[id] ?? 'auto', contributionLabel,
    })
  }
  nodes.sort((a, b) => (a.source.rowIndex ?? -1) - (b.source.rowIndex ?? -1)
    || statusRank[a.status] - statusRank[b.status] || a.name.localeCompare(b.name))
  const actor = names.get(row?.chr) ?? row?.chrName ?? row?.chr ?? '角色未记录'
  const skill = skillName || '技能未记录'
  return {
    nodes,
    currentSkill: {
      actor, skill, rowIndex: row?.rowIndex ?? null,
      label: `第 ${(row?.rowIndex ?? -1) + 1} 步 · ${actor} · ${skill}`,
      time: row?.t ?? null, timeText: formatSeconds(row?.t), hitCount: hits.length,
    },
  }
}
