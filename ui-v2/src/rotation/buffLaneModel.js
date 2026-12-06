// Buff 窗口分列模型（展示层）：把引擎的全程窗口历史按「角色·技能」分列。
// 只做归一与排布，不改任何计算；未知来源永远排最后。
import { EVENT_TYPES } from './axisEvent.js'

// 引擎的「常驻」写法：TL.preloadBuffs 用 end = 1e4。画到轴上时必须钳制到轴长。
const PERMANENT_END = 1000
const EPS = 1e-9

const num = value => {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

// 轴长：优先用引擎给的 duration；没有就从窗口里推（常驻窗口不算）。
function axisSpan(records, duration) {
  const given = num(duration)
  if (given !== null && given > 0) return given
  let span = 0
  for (const record of records) {
    const end = num(record.end)
    if (end !== null && end < PERMANENT_END) span = Math.max(span, end)
  }
  return span > 0 ? span : 1
}

const memberOf = (chrKey, chrName, members) => members.find(member =>
  [member.key, member.name].includes(chrKey) || [member.key, member.name].includes(chrName))

const skillNameOf = (member, skillId, fallback) =>
  member?.skills?.find(item => item.id === skillId)?.name || fallback || skillId

// 分组键 = 角色名·技能名；事件按事件类型分组；来源不明（常驻预加载等）归到最后一列。
export function resolveBuffSource(record, members = []) {
  const chrKey = String(record.sourceChrKey ?? '')
  const rawName = String(record.sourceChr ?? '')
  const skillId = String(record.sourceSkillId ?? '')
  const event = String(record.sourceEvent ?? '')
  const member = memberOf(chrKey, rawName, members)
  const chr = member?.name || rawName || chrKey
  const kind = record.sourceKind === 'skill' && skillId ? 'skill'
    : record.sourceKind === 'event' && event ? 'event' : 'unknown'
  if (kind === 'skill') {
    const skillName = skillNameOf(member, skillId, String(record.sourceSkillName ?? ''))
    return { kind, key: `skill|${chrKey}|${skillId}`, colorKey: `${chrKey || chr}·${skillId}`,
      chr, chrKey, skillId, skillName, event: '', label: `${chr}·${skillName}` }
  }
  if (kind === 'event') {
    const eventName = EVENT_TYPES[event] ?? event
    return { kind, key: `event|${chrKey}|${event}`, colorKey: `${chrKey || chr}·event:${event}`,
      chr, chrKey, skillId: '', skillName: '', event, label: `${chr}·${eventName}` }
  }
  return { kind: 'unknown', key: 'unknown', colorKey: 'unknown',
    chr: '', chrKey: '', skillId: '', skillName: '', event: '', label: '来源不明' }
}

// 一次窗口 = 一次 set（同 id 再 set 就是新窗口）；`rows` 保留「哪些轴行又续过这条窗」（只做取证）。
function makeWindow(record, source, span, index) {
  const declaredStart = num(record.start) ?? 0
  const declaredEnd = num(record.end)
  const closedAt = num(record.closedAt)
  const permanent = declaredEnd !== null && declaredEnd >= PERMANENT_END
  const start = Math.min(span, Math.max(0, declaredStart))
  const finish = Math.min(span, Math.max(start, closedAt ?? declaredEnd ?? start))
  const rows = (Array.isArray(record.rowHits) ? record.rowHits : [])
    .map(hit => (Number.isInteger(hit?.rowIdx) ? hit.rowIdx : null))
    .filter(row => row !== null)
  const sourceRowIdx = Number.isInteger(record.sourceRowIdx) ? record.sourceRowIdx : null
  return {
    key: `${record.id}#${record.sequence ?? index}`,
    id: String(record.id ?? ''), name: String(record.name ?? record.id ?? ''),
    buffId: String(record.id ?? ''), buffName: String(record.name ?? record.id ?? ''),
    laneKey: source.key, colorKey: source.colorKey, kind: source.kind,
    start, end: finish, declaredStart, declaredEnd, closedAt,
    closeReason: String(record.closeReason ?? ''), closeKnown: record.closeKnown === true,
    origin: String(record.origin ?? ''),
    permanent, clipped: permanent || (declaredEnd ?? finish) > finish + EPS,
    sourceRowIdx,
    rows: [...new Set([...(sourceRowIdx === null ? [] : [sourceRowIdx]), ...rows])].sort((a, b) => a - b),
    sequence: Number.isInteger(record.sequence) ? record.sequence : index,
    track: 0,
  }
}

const byWindow = (a, b) => (a.start - b.start) || (a.sequence - b.sequence) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

// 同列重叠窗口上下错开：按开始时间做区间着色，撞上就换下一行。
function assignTracks(windows) {
  const trackEnds = []
  for (const window of [...windows].sort(byWindow)) {
    const free = trackEnds.findIndex(end => end <= window.start + EPS)
    if (free >= 0) {
      trackEnds[free] = window.end
      window.track = free
    } else {
      window.track = trackEnds.length
      trackEnds.push(window.end)
    }
  }
  return trackEnds.length
}

function makeLane(source, windows, order) {
  const sorted = [...windows].sort(byWindow)
  const rows = [...new Set(sorted.map(window => window.sourceRowIdx).filter(Number.isInteger))]
    .sort((a, b) => a - b)
  return {
    key: source.key, colorKey: source.colorKey, kind: source.kind,
    chr: source.chr, chrKey: source.chrKey, skillId: source.skillId,
    skillName: source.skillName, event: source.event, label: source.label,
    // sourceName = UI 侧的分列名（技能名 / 事件类型 / 来源不明），与 label 同源，只去掉角色前缀。
    sourceName: source.kind === 'skill' ? (source.skillName || source.skillId)
      : source.kind === 'event' ? (EVENT_TYPES[source.event] ?? source.event) : '来源不明',
    order, trackCount: Math.max(1, assignTracks(windows)),
    start: sorted[0].start, end: Math.max(...sorted.map(window => window.end)),
    sourceRowIdx: rows.length ? rows[0] : null, sourceRowIdxs: rows,
    windows: sorted,
  }
}

export function buildBuffLanes(history = [], members = [], duration = 0) {
  const records = Array.isArray(history) ? history : []
  const roster = Array.isArray(members) ? members : []
  const span = axisSpan(records, duration)
  const windows = []
  const sources = new Map()
  for (const [index, record] of records.entries()) {
    const source = resolveBuffSource(record, roster)
    sources.set(source.key, source)
    windows.push(makeWindow(record, source, span, index))
  }
  const grouped = new Map()
  for (const window of windows) {
    if (!grouped.has(window.laneKey)) grouped.set(window.laneKey, [])
    grouped.get(window.laneKey).push(window)
  }
  const lanes = [...grouped].map(([key, list]) => makeLane(sources.get(key), list, 0))
  lanes.sort((a, b) => (a.kind === 'unknown') - (b.kind === 'unknown')
    || (a.start - b.start) || a.label.localeCompare(b.label, 'zh-Hans-CN'))
  lanes.forEach((lane, index) => { lane.order = index })
  const ordered = lanes.flatMap(lane => lane.windows)
  const sourceRowIdx = new Map()
  for (const window of ordered) {
    if (!Number.isInteger(window.sourceRowIdx)) continue
    if (!sourceRowIdx.has(window.sourceRowIdx)) sourceRowIdx.set(window.sourceRowIdx, [])
    sourceRowIdx.get(window.sourceRowIdx).push(window)
  }
  return {
    duration: span,
    lanes,
    windows: ordered,
    sourceRowIdx,
    colorKey: Object.fromEntries(lanes.map(lane => [lane.key, lane.colorKey])),
    trackCount: lanes.reduce((sum, lane) => sum + lane.trackCount, 0),
  }
}

// 薄适配：UI 侧约定的 `buildBuffLanes(history, rows, sourceNames)` ——
//   rows        = 展示轴行（每项至少 {rowIndex, chr, skill}，可选 chrName/name 作显示名）
//   sourceNames = rowIndex → 技能名（普通对象或 Map）
// 内部仍走 members/duration 那一套：rows 拼成 members（技能名按行注入），duration 走 options.duration。
export function buildBuffLanesFromRows(history = [], rows = [], sourceNames = {}, options = {}) {
  const nameOf = index => (sourceNames instanceof Map ? sourceNames.get(index) : sourceNames?.[index])
  const roster = []
  const addSkill = (chrKey, chrName, skillId, skillName) => {
    if (!chrKey || !skillId) return
    let member = roster.find(item => item.key === chrKey)
    if (!member) {
      member = { key: chrKey, name: chrName || chrKey, skills: [] }
      roster.push(member)
    }
    if (!member.skills.some(item => item.id === skillId)) {
      // 没给名字就不登记名字：留给引擎记录里的 sourceSkillName 当回落（不把列名做成技能 id）。
      member.skills.push(skillName ? { id: skillId, name: skillName } : { id: skillId })
    }
  }
  for (const [index, row] of (Array.isArray(rows) ? rows : []).entries()) {
    const rowIndex = Number.isInteger(row?.rowIndex) ? row.rowIndex : index
    const chrKey = String(row?.chr ?? '')
    addSkill(chrKey, String(row?.chrName ?? row?.name ?? ''), String(row?.skill ?? ''), String(nameOf(rowIndex) ?? ''))
  }
  const records = (Array.isArray(history) ? history : []).map(record => {
    if (!Number.isInteger(record?.sourceRowIdx)) return record
    const name = String(nameOf(record.sourceRowIdx) ?? '')
    return name ? { ...record, sourceSkillName: name } : record
  })
  return buildBuffLanes(records, roster, options?.duration ?? 0)
}