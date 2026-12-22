import { buffDisplayName } from '../rotation/buffDisplayText.js'
import { buffTraceView, buffWindowView } from '../rotation/buffEvidenceText.js'
import { buffCategoryOf } from '../rotation/buffCatalog.js'
import { closeReasonLabel } from '../rotation/resourceFlow.js'
import { EVENT_TYPES } from '../rotation/axisEvent.js'
import { inAnalysisRange } from './analysisLedger.js'

const categoryOrder = ['normal', 'circuit', 'skill', 'liberation', 'intro', 'outro', 'innate', 'weapon', 'chain', 'set', 'firstEcho', 'other']

export function analysisWindowOwner(window, members = []) {
  const byName = members.find(member => String(window?.name || '').startsWith(member.name))
  if (byName) return byName
  const weaponOwner = /^wp:([^:]+)/.exec(String(window?.id || ''))?.[1]
  if (weaponOwner) return members.find(member => [member.key, member.name].includes(weaponOwner)) ?? null
  const setId = window?.fromSet || /^(?:set_)?([^_]+)_p\d/.exec(String(window?.id || ''))?.[1]
  if (setId) return members.find(member => member.set === setId || member.setName === setId) ?? null
  const source = window?.sourceChr || window?.sourceChrKey
  return members.find(member => [member.key, member.name].includes(source)) ?? null
}

export function analysisWindowCategory(window) {
  const name = String(window?.name || ''), id = String(window?.id || ''), skill = String(window?.sourceSkillId || '')
  let sourceKind = 'other'
  if (id.startsWith('wp:')) sourceKind = 'weapon'
  else if (id.startsWith('first-echo:') || /首位声骸/.test(name)) sourceKind = 'firstEcho'
  else if (/件套/.test(name) || id.startsWith('set_') || /_p\d/.test(id) || window?.origin === 'set') sourceKind = 'set'
  else if (/固有/.test(name)) sourceKind = 'innate'
  else if (/延奏|烟岚|下次延奏/.test(name) || /^延/.test(skill)) sourceKind = 'outro'
  else if (/变奏/.test(name) || /^变/.test(skill)) sourceKind = 'intro'
  else if (/共鸣解放/.test(name) || /^r/i.test(skill)) sourceKind = 'liberation'
  else if (/共鸣技能/.test(name) || /^e/i.test(skill)) sourceKind = 'skill'
  else if (/共鸣回路/.test(name)) sourceKind = 'circuit'
  else if (/常态攻击|普攻/.test(name) || /^[az]/i.test(skill)) sourceKind = 'normal'
  return buffCategoryOf({ sourceKind, sourceType: window?.sourceType, chain: window?.chain, setName: window?.setName, sourceSkill: window?.sourceSkill })
}

function windowBelongsToTeam(window, members) {
  if (!members?.length) return true
  const source = window?.sourceChr || window?.sourceChrKey
  if (source && !members.some(member => [member.key, member.name].includes(source))) return false
  return Boolean(analysisWindowOwner(window, members)) || !source
}

export function selectAnalysisBuffs(result, ledger, members, zoneLabels) {
  const history = result.buffWindowHistory ?? []
  const snapshotOnly = !history.length && Boolean(result.buffs?.length)
  const candidates = snapshotOnly ? result.buffs.filter(buff => !buff.gated) : history
  const raw = candidates.filter(window => windowBelongsToTeam(window, members))
  const windowNames = new Map(raw.map(window => [window.id, window.name]))
  const readsByInstance = new Map(), readsByBuff = new Map(), hitEvidence = new Map()
  const add = (map, key, value) => {
    const entries = map.get(key)
    if (entries) entries.push(value)
    else map.set(key, [value])
  }
  for (const record of ledger.records) {
    const hit = record.hit
    if (!hit) continue
    const traces = new Map((hit.buffTrace ?? []).filter(trace => trace?.id).map(trace => [trace.id, trace]))
    const effectIds = new Set(hit.effectBuffIds ?? [])
    const ids = new Set([...traces.keys(), ...effectIds, ...(hit.buffIds ?? []), ...(hit.detail?.appliedBuffIds ?? [])])
    const names = new Map((hit.buffIds ?? []).map((id, index) => [id, hit.buffs?.[index]]))
    const items = []
    for (const id of ids) {
      const trace = traces.get(id)
      const separateEffect = effectIds.has(id)
      const evidence = buffTraceView({ ...trace, effect: separateEffect })
      const instance = trace?.status === 'skill' ? (trace.contribution?.instanceId ?? trace.instanceId) : null
      const item = { ...evidence, id, instance, record, separateEffect,
        name: buffDisplayName(trace?.name || names.get(id) || windowNames.get(id), zoneLabels), contribution: trace?.contribution ?? null }
      items.push(item)
      if (evidence.status !== 'covered') continue
      add(readsByBuff, id, item)
      if (instance) add(readsByInstance, instance, item)
    }
    hitEvidence.set(record.key, items)
  }
  const byKey = new Map()
  const windows = raw.map((window, index) => {
    const key = `window:${index}`
    const start = Number.isFinite(window.start) ? window.start : null
    const declaredEnd = Number.isFinite(window.end) && (start === null || window.end >= start) ? window.end : null
    const actualEnd = window.closeKnown === true && Number.isFinite(window.closedAt) ? window.closedAt : null
    const stillOpen = !snapshotOnly && window.closeReason === 'end_of_axis'
    const confirmedEnd = actualEnd ?? (stillOpen ? Math.min(ledger.range.end, declaredEnd ?? Infinity) : null)
    const exact = !snapshotOnly && window.windowConfirmed === true && start !== null && confirmedEnd !== null && confirmedEnd >= start
    const visualEnd = exact ? confirmedEnd : (actualEnd ?? declaredEnd ?? start)
    const sourceRow = !snapshotOnly && window.triggerConfirmed === true ? ledger.stepsByRow.get(window.sourceRowIdx) : null
    const triggerRole = !snapshotOnly && window.triggerConfirmed === true ? (window.sourceChr || sourceRow?.actorName) : null
    const member = members.find(item => [item.key, item.name].includes(triggerRole) || (triggerRole && item.key === window.sourceChrKey))
    const owner = analysisWindowOwner(window, members)
    const category = analysisWindowCategory(window)
    const actor = member ?? members.find(item => [item.key, item.name].includes(window.sourceChr) || item.key === window.sourceChrKey) ?? owner
    const label = snapshotOnly ? '仅末次快照' : stillOpen ? '轴末仍开' : closeReasonLabel(window.closeReason)
    const view = buffWindowView(window)
    const item = { key, buffId: window.id, name: buffDisplayName(window.name, zoneLabels),
      actor: actor?.key ?? triggerRole ?? null, actorName: actor?.name ?? triggerRole ?? '触发角色未记录',
      ownerKey: owner?.key ?? null, ownerName: owner?.name ?? '来源未归属',
      categoryKey: category.key, categoryLabel: owner ? `${owner.name} · ${category.label}` : `${category.label} · 来源未归属`,
      start, declaredEnd, actualEnd, exact, visualEnd, stillOpen, label, sourceRow,
      triggerAt: window.triggerConfirmed === true && Number.isFinite(window.triggerAt) ? window.triggerAt : null,
      sourceName: window.triggerConfirmed === true ? (window.sourceSkillName || EVENT_TYPES[window.sourceEvent] || sourceRow?.name) : null,
      state: snapshotOnly ? 'snapshot' : stillOpen ? 'open' : actualEnd !== null ? 'closed' : 'unknown',
      lifecycle: snapshotOnly ? label : view.stateLabel, window,
      reads: readsByInstance.get(window.instanceId) ?? [] }
    byKey.set(key, item)
    return item
  }).sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity))
  return { windows, byKey, snapshotOnly, hitEvidence, readsByBuff }
}

export function filterAnalysisWindows(windows, range, { query = '', actor = 'all', state = 'all' } = {}) {
  const text = query.trim().toLocaleLowerCase('zh-CN')
  return windows.filter(item => (actor === 'all' || (actor === 'unknown' ? item.actor === null : item.actor === actor))
    && (state === 'all' || state === item.state) && (!text || item.name.toLocaleLowerCase('zh-CN').includes(text))
    && (item.start === null || item.start <= range.end)
    && (item.visualEnd === null || item.visualEnd >= range.start || (!item.exact && item.actualEnd === null && item.declaredEnd === null)))
}

export function analysisBuffGroups(windows, range) {
  const groups = new Map()
  for (const item of windows) {
    const key = item.buffId ?? item.key
    const group = groups.get(key) ?? { key, name: item.name, windows: [], lowerBound: false }
    group.windows.push(item)
    if (!item.exact) group.lowerBound = true
    groups.set(key, group)
  }
  for (const group of groups.values()) {
    let stop = range.start, duration = 0, confirmed = 0
    for (const item of group.windows.filter(entry => entry.exact).sort((a, b) => a.start - b.start)) {
      const end = Math.min(range.end, item.visualEnd)
      const start = Math.max(range.start, item.start)
      if (end < start) continue
      confirmed++
      duration += Math.max(0, end - Math.max(stop, start))
      stop = Math.max(stop, end)
    }
    group.duration = confirmed ? duration : null
    group.ratio = confirmed && range.end > range.start ? duration / (range.end - range.start) : null
  }
  return [...groups.values()]
}

export function analysisBuffLanes(windows, range, groupBy) {
  const groups = new Map()
  for (const item of windows) {
    if (item.start === null) continue
    const right = Math.min(range.end, item.visualEnd ?? item.start)
    const left = Math.max(range.start, item.start)
    if (right < left) continue
    const key = groupBy === 'buff' ? (item.buffId ?? item.key) : (item.actor ?? 'unknown')
    const lane = groups.get(key) ?? { key, actor: item.actor, label: groupBy === 'buff' ? item.name : item.actorName, tracks: [[]] }
    lane.tracks[0].push({ ...item, left, right, marker: inAnalysisRange(item.triggerAt, range) ? item.triggerAt : null })
    groups.set(key, lane)
  }
  return [...groups.values()]
}

export function analysisBuffRows(windows, range) {
  const rows = new Map()
  for (const item of windows) {
    if (item.start === null) continue
    const right = Math.min(range.end, item.visualEnd ?? item.start)
    const left = Math.max(range.start, item.start)
    if (right < left) continue
    const key = item.buffId ?? item.key
    const row = rows.get(key) ?? { key, buffId: item.buffId, label: item.name, actor: item.ownerKey ?? item.actor,
      categoryKey: item.categoryKey ?? 'other', categoryLabel: item.categoryLabel ?? item.name, bars: [] }
    row.bars.push({ ...item, left, right, marker: inAnalysisRange(item.triggerAt, range) ? item.triggerAt : null })
    rows.set(key, row)
  }
  return [...rows.values()]
    .sort((left, right) => categoryOrder.indexOf(left.categoryKey) - categoryOrder.indexOf(right.categoryKey)
      || left.categoryLabel.localeCompare(right.categoryLabel, 'zh-CN')
      || left.label.localeCompare(right.label, 'zh-CN'))
}

/** 当前选中 Buff 窗口反向关联到实际吃到它的轴步。 */
export function analysisBuffReadStepKeys(buffs, ledger, selected) {
  const keys = new Set()
  if (!selected || selected.kind !== 'window' || !buffs) return keys
  const add = record => {
    if (!record) return
    if (Number.isInteger(record.rowIndex)) {
      const step = ledger?.stepsByRow?.get(record.rowIndex)
      if (step) keys.add(step.key)
    }
    if (record.kind === 'step') keys.add(record.key)
  }
  const reads = selected.reads?.length
    ? selected.reads
    : (buffs.readsByBuff?.get(selected.buffId) ?? []).filter(read => !read.instance
      && selected.start !== null && read.record?.t >= selected.start && read.record?.t <= (selected.visualEnd ?? Infinity))
  for (const read of reads) add(read.record)
  return keys
}

/** 当前选中轴步/命中实际“本技能吃到”的 Buff 窗口。 */
export function analysisEatenBuffKeys(buffs, ledger, selected) {
  const keys = new Set()
  if (!selected || !buffs) return keys
  const records = []
  const add = item => {
    if (!item) return
    if (item.hit) records.push(item)
    for (const child of item.items ?? []) add(child)
  }
  add(selected)
  if (selected.kind === 'step') {
    const step = ledger?.stepsByRow?.get(selected.rowIndex) ?? ledger?.steps?.find(item => item.key === selected.key)
    for (const related of step?.related ?? []) add(related)
  }
  for (const record of records) {
   const evidence = buffs.hitEvidence?.get(record.key) ?? []
    const covered = evidence.filter(item => item.status === 'covered')
    if (!covered.length) continue
    const ids = new Set(covered.map(item => item.id))
    const instances = new Set(covered.map(item => item.instance).filter(Boolean))
    for (const window of buffs.windows ?? []) {
      const instanceId = window.window?.instanceId
      if ((instanceId && instances.has(instanceId))
        || (ids.has(window.buffId) && window.start !== null && record.t >= window.start && record.t <= (window.visualEnd ?? Infinity))) keys.add(window.key)
    }
  }
  return keys
}
