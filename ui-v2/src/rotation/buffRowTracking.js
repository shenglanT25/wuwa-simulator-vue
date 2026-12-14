import { formatSeconds } from './skillSegments.js'
import { buffLifecycleLabel, buffConditionLabel, buffTraceView, buffWindowView } from './buffEvidenceText.js'
import { closeReasonLabel } from './resourceFlow.js'
import { buffDisplayName } from './buffDisplayText.js'

export const buffStates = {
  trigger: { mark: '◆', label: '本拍触发／续窗' },
  delayed: { mark: '◇', label: '派生开窗 · 本行是来源' },
  used: { mark: '●', label: '实际吃到' },
  unused: { mark: '○', label: '窗口存在，本次没吃到' },
  inactive: { mark: '–', label: '候选本次未触发' },
  unknown: { mark: '?', label: '未记录／待确认' },
}
const order = Object.keys(buffStates)
const closed = w => w.closeKnown === true && Number.isFinite(w.closedAt)
const stop = w => Math.min(w.end ?? Infinity, closed(w) ? w.closedAt : Infinity)
const uncertain = w => !closed(w) && ['off', 'delete', 'refresh'].includes(w.closeReason)
const contains = (w, t) => Number.isFinite(t) && Number.isFinite(w.start) && w.start <= t && t <= stop(w)
// 开窗、关窗和命中可能同秒，窗口账本没有同刻逐击顺序；边界不选实例。
const inside = (w, t) => contains(w, t) && !uncertain(w) && Number.isFinite(stop(w)) && w.start < t && t < stop(w)
const time = value => Number.isFinite(value) ? `${formatSeconds(value)} 秒` : '未记录'
const triggerMode = mode => ({ active: '主动', passive: '被动' })[mode] ?? '未记录'
const step = index => Number.isInteger(index) ? `第 ${index + 1} 步` : '未记录'

export function describeBuffWindow(w) {
  const view = buffWindowView(w)
  const source = [view.sourceRole === '来源角色未记录' ? '' : view.sourceRole,
    view.sourceSkill === '技能未记录' ? '' : view.sourceSkill].filter(Boolean).join(' · ')
  const mode = triggerMode(w.triggerMode)
  const end = closed(w) ? `${time(w.closedAt)}${({ expire: '（到期）', refresh: '（覆盖刷新）', overwrite: '（被新实例覆盖）', off: '（撤销）', delete: '（移除）' })[w.closeReason] ?? ''}`
    : w.closeReason === 'end_of_axis' ? '轴末仍开，实际结束未记录' : '实际结束未记录'
  const actual = Number.isFinite(w.triggerAt) && w.triggerAt !== w.start ? `；开窗事件时刻：${time(w.triggerAt)}` : ''
  const action = w.sourceAction
  const origin = w.sourceDerived && w.triggerConfirmed && Number.isInteger(w.sourceRowIdx)
    ? `\n来源动作：${step(w.sourceRowIdx)} · ${action?.skillName || '技能未记录'} · ${time(action?.at)}` : ''
  const start = w.sourceDerived && w.triggerConfirmed ? `窗口开始：${time(w.start)}（派生事件）`
    : `开始：${step(w.triggerConfirmed ? w.sourceRowIdx : null)} · ${time(w.start)}`
  const conditions = (w.conditions ?? []).map(c => `${buffConditionLabel(c.name)} ${time(c.at)}–${time(c.until)}`).join('；')
  const consumed = (w.consumedHits ?? []).length
  return `${buffDisplayName(w.name)}\n状态：${view.stateLabel}；触发方式：${mode}；来源：${w.triggerConfirmed && source ? source : '来源未记录'}${origin}\n${start}${actual}；结束：${end}；声明结束：${time(w.end)}${conditions ? `\n触发条件：${conditions}` : ''}${consumed ? `\n实际读取：${consumed} 次命中` : ''}`
}

function hitReads(hit) {
  const evidence = new Map((hit.buffTrace ?? []).filter(b => b?.id).map(b => [b.id, b]))
  // 旧 buffIds（固定伤害可能回退到 nowActive）及 appliedBuffIds（在部分乘区门前写入）都不是实际读取证明。
  for (const id of hit.effectBuffIds ?? []) evidence.set(id, { ...evidence.get(id), id, effect: true })
  return evidence
}

function classify(hit, trace, candidate, windows, historyKnown, openedHere) {
  const possible = windows.filter(w => contains(w, hit.t))
  const definite = possible.length === 1 && inside(possible[0], hit.t) ? possible[0] : null
  const view = trace ? buffTraceView(trace) : null
  if (view?.status === 'covered') return ['used', definite]
  if (view?.status === 'not-covered') return ['unused', definite]
  if (!trace && Array.isArray(hit.buffTrace) && Number.isFinite(hit.t)) {
    if (definite && candidate) return ['unused', definite]
    if ((candidate?.triggerCandidate || candidate?.state === 'off') && candidate.status === 'inactive' && historyKnown && !openedHere && !possible.length && windows.every(w =>
      Number.isFinite(w.start) && (!uncertain(w) || hit.t < w.start || hit.t > stop(w)))) return ['inactive', null]
  }
  return ['unknown', definite]
}

// 只按真实 Buff id 和原始行归属聚合。候选的 sourceLabel/sourceRowIdx 是近似提示，不用于跳转。
export function buildBuffRowTracking(result = {}, rows = [], inspections = []) {
  const byId = new Map(), triggers = new Map(), options = new Map()
  const rowOf = new Map(rows.map(row => [row.rowIndex, row]))
  const historyKnown = Array.isArray(result.buffWindowHistory)
  const nameOf = (id, name) => { const display = buffDisplayName(name); if (!options.has(id) || display !== 'Buff 名称未记录') options.set(id, display) }
  for (const w of result.buffWindowHistory ?? []) {
    if (!w.id) continue
    nameOf(w.id, w.name)
    if (!byId.has(w.id)) byId.set(w.id, [])
    byId.get(w.id).push(w)
    for (const entry of w.rowHits ?? []) {
      if (!rowOf.has(entry.rowIdx)) continue
      if (!triggers.has(entry.rowIdx)) triggers.set(entry.rowIdx, [])
      triggers.get(entry.rowIdx).push({ w, at: entry.t, rowIndex: entry.rowIdx,
        state: entry.derived ? 'delayed' : 'trigger', scheduled: entry.scheduled, mode: entry.triggerMode })
    }
  }
  const candidates = new Map(rows.map(row => [row.rowIndex, new Map(
    Object.entries(inspections[row.rowIndex]?.settings?.buffs ?? {}).flatMap(([group, buffs]) =>
      buffs.filter(b => b.id).map(b => {
        const triggerCandidate = group === 'selfSkill'
        if (triggerCandidate || b.state === 'off' || byId.has(b.id)) nameOf(b.id, b.name)
        return [b.id, { ...b, triggerCandidate }]
      })),
  )]))
  const hitMap = new Map()
  const rowsMap = new Map()
  function forRow(rowIndex) {
    if (rowsMap.has(rowIndex)) return rowsMap.get(rowIndex)
    const ids = result.rows?.[rowIndex]?.hitIndexes ?? []
    const out = summarize(ids.map(i => result.hits?.[i]).filter(Boolean), candidates.get(rowIndex), triggers.get(rowIndex))
    rowsMap.set(rowIndex, out)
    return out
  }
  function forHits(hitOrGroup) {
    if (!hitOrGroup) return []
    if (!hitMap.has(hitOrGroup)) hitMap.set(hitOrGroup, summarize(hitOrGroup.hits ?? [hitOrGroup]))
    return hitMap.get(hitOrGroup)
  }
  function summarize(hits, configured = new Map(), opened = []) {
    const cells = new Map()
    const entry = id => {
      if (!cells.has(id)) cells.set(id, { id, name: options.get(id) ?? 'Buff 名称未记录', triggers: [], hits: [] })
      return cells.get(id)
    }
    for (const trigger of opened) entry(trigger.w.id).triggers.push(trigger)
    for (const hit of hits) {
      const evidence = hitReads(hit)
      const legacy = new Set([...(hit.buffIds ?? []), ...(hit.detail?.appliedBuffIds ?? [])])
      for (const id of new Set([...evidence.keys(), ...configured.keys(), ...legacy])) {
        const trace = evidence.get(id), candidate = configured.get(id)
        // 候选可能只是配装可操作项；没有逐击／窗口／本行触发资格证据的，不铺状态。
        const contextual = !trace && legacy.has(id)
        const windows = byId.get(id) ?? []
        const [state, window] = classify(hit, trace ?? (contextual ? { status: 'unknown' } : null), candidate,
          windows, historyKnown, cells.get(id)?.triggers.length)
        if (!trace && !contextual && state === 'unknown' && !candidate?.triggerCandidate && candidate?.state !== 'off' &&
          !windows.some(w => contains(w, hit.t))) continue
        entry(id).hits.push({ state, window, time: hit.t, name: hit.name || '技能未记录', index: hit.idx,
          reason: trace?.exclusionReason ?? '',
          channel: trace?.effect ? (trace.status === 'skill' ? '直伤与效应' : '效应') : trace?.status === 'skill' ? '直伤' : '' })
      }
    }
    return [...cells.values()].map(cell => {
      const states = order.filter(state => cell.triggers.some(item => item.state === state) || cell.hits.some(hit => hit.state === state))
      const recorded = [...new Set([...cell.triggers.map(item => item.w), ...cell.hits.map(hit => hit.window).filter(Boolean)])]
      const source = new Set(cell.triggers.length ? cell.triggers.map(item => item.rowIndex)
        : cell.hits.filter(hit => hit.state !== 'inactive').map(hit => hit.window?.triggerConfirmed ? hit.window.sourceRowIdx : null))
      const index = source.size === 1 ? [...source][0] : null
      return { ...cell, states, windows: recorded, sourceRowIdx: rowOf.has(index) ? index : null }
    }).sort((a, b) => order.indexOf(a.states[0]) - order.indexOf(b.states[0]))
  }
  // 先登记真实命中上的 Buff 名，让下拉能列出未建窗但有读取记录的 Buff。
  for (const hit of result.hits ?? []) {
    for (const trace of hit.buffTrace ?? []) if (trace?.id) nameOf(trace.id, trace.name)
    for (const id of hit.effectBuffIds ?? []) nameOf(id)
    for (const [index, id] of (hit.buffIds ?? []).entries()) nameOf(id, hit.buffs?.[index])
    for (const id of hit.detail?.appliedBuffIds ?? []) nameOf(id)
  }
  return { forRow, forHits, options: [...options].map(([id, name]) => ({ id, name })), byId }
}

export function buffCellTitle(cell) {
  const hitLines = cell.hits.map(hit => `${hit.index == null ? '命中' : `命中 ${hit.index}`} ${hit.name || ''} · ${time(hit.time)}：${buffStates[hit.state].label}${hit.channel ? `（${hit.channel}）` : ''}${hit.reason ? `；${hit.reason}` : ''}${hit.window ? `；处于 ${time(hit.window.start)} 起的同 ID 窗口内` : hit.state !== 'inactive' ? '；本击窗口归属未记录' : ''}`)
  const triggers = cell.triggers.map(item => item.state === 'delayed'
    ? `${item.scheduled ? '本行安排的派生开窗' : '本行派生事件开窗／续窗'}：${time(item.at)}（${triggerMode(item.mode)}）`
    : `本拍开窗／续窗：${step(item.rowIndex)} · ${time(item.at)}（${triggerMode(item.mode)}）`)
  return [buffDisplayName(cell.name), ...triggers, ...hitLines, ...cell.windows.map(describeBuffWindow),
    ...(cell.windows.length ? [] : ['开窗来源、触发方式、覆盖结束：未记录或无法定位到本次命中']),
    cell.sourceRowIdx == null ? '无可唯一定位的轴行；点击筛选此 Buff' : `点击定位${step(cell.sourceRowIdx)}`].join('\n')
}
