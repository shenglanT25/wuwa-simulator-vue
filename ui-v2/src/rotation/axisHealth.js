import { rowStatusBadges } from './axisRowBadges.js'
import { anomalySummary, blockingAnomalies } from './resourceAnomaly.js'

export const priorities = ['P0', 'P1', 'P2', 'P3']
const present = value => value != null && value !== ''
const time = value => Number(value.toFixed(6))

function inspectFields(row, settings, report) {
  const badges = rowStatusBadges(row)
  for (const field of settings.deadFields ?? []) {
    report('P2', 'dead-field', '手改字段没有读者', `${field.label} ${field.key}=${field.value}，可在本行设置清除`, 'dead', field.key)
  }
  if (present(row.spend) && settings.spendUsable === false && !settings.resource?.blaze && !settings.trackedResource) {
    report('P2', 'dead-field', '消耗覆盖没有对应输入', `spend=${row.spend}，本技能无消耗读者`, 'settings', 'spend')
  }
  for (const term of Object.keys(row.cond ?? {})) {
    if (settings.conditionTerms?.[term]?._deprecated) report('P2', 'dead-field', '已废弃条件仍标手改', `${term}=${row.cond[term]}`, 'conditions', term)
  }
  const unknown = Object.keys(row.resourceOverrides ?? {}).filter(key => !settings.trackedResource || !['before', 'spend'].includes(key))
  if (unknown.length && badges.includes('资源')) {
    report('P2', 'stuck-badge', '资源徽章包含无法编辑的覆盖', `resourceOverrides 中的 ${unknown.join('、')} 没有可用控件`, 'settings')
  }
  const decl = settings.resourceStates?.rows
  if (decl) {
    const keys = new Set(decl.map(item => item.key))
    const extra = new Set(['before', 'after'].flatMap(k => Object.keys(row.resourceStateOverrides?.[k] ?? {})).filter(k => !keys.has(k)))
    if (extra.size) report('P2', 'unknown-resource', '存在未声明的资源覆盖', [...extra].join('、'), 'resources', [...extra][0])
  }
  const fields = (settings.fields ?? []).filter(field => present(row[field.row]))
  if (fields.length) {
    const evidence = fields.map(f => `${f.label} ${f.row}=${row[f.row]}`).join('、')
    if (settings.fieldsActive === false) {
      report('P2', 'ignored-seed', '本行起手字段不生效', `${evidence}，仅第 ${settings.fieldsFirstRow} 步生效`, 'inactive')
    } else if (!badges.includes('资源')) {
      report('P3', 'missing-badge', '显式起手值未标资源徽章', evidence, 'seed', fields[0].row)
    }
  }
  if (row.switchPolicy && !row.segPlan) report('P2', 'orphan-policy', '切人策略未启用', '存有 switchPolicy，未启用 segPlan', 'plan')
  else if (row.segPlan && !badges.includes('手改')) report('P3', 'missing-badge', '段计划未标手改', Object.keys(row.segPlan).join('、') || 'segPlan', 'plan')
}

// red 可能只是候选。只报与“角色未享受”标签矛盾或缺证据的项，不重写引擎状态。
function inspectCandidates(row, settings, hits, windows, report) {
  if (!hits.length) return
  const groups = new Map()
  for (const buff of Object.values(settings.buffs ?? {}).flat()) {
    if (buff.status !== 'red' || buff.direct || buff.effect || buff.live) continue
    const id = buff.id
    if (hits.some(hit => hit.effectBuffIds?.includes(id) || hit.detail?.appliedBuffIds?.includes(id) ||
      hit.buffTrace?.some(trace => trace.id === id))) continue
    const forcedOff = (row.buffStates?.[id] ?? buff.state) === 'off'
    const complete = hits.every(hit => Array.isArray(hit.buffTrace) && Number.isFinite(hit.t))
    const overlaps = windows?.some(w => w.id === id && hits.some(hit => w.start <= hit.t &&
      hit.t <= Math.min(w.end ?? Infinity, w.closedAt ?? Infinity)))
    const reason = forcedOff ? '本行强制关闭' : complete && windows && !overlaps ? '命中时未见触发窗口' : '触发情况待确认'
    if (!groups.has(reason)) groups.set(reason, [])
    groups.get(reason).push(id)
  }
  for (const [reason, ids] of groups) {
    report('P1', 'buff-candidate', `候选标为角色未享受，但${reason}`, `无本行受益追踪 · ${ids.join('、')}`, 'candidate', ids[0])
  }
}

function inspectTiming(result, at) {
  for (const item of blockingAnomalies(result.resourceAnomalies)) {
    at(item.rowIndex)('P1', 'resource-anomaly', '资源异常待处置', anomalySummary(item), 'anomaly', item.id)
  }
  for (const record of result.resourceStateLedger ?? []) {
    const { rowIndex, t, lastT } = record
    if (!Number.isFinite(t) || !Number.isFinite(lastT) || t === lastT) continue
    const span = `${time(t)} → ${time(lastT)} 秒`
    if (lastT < t) at(rowIndex)('P1', 'resource-time', '资源记录末刻早于起点', span, 'resources')
    else at(rowIndex)('P3', 'resource-span', '多拍合并，无法逐拍核对', `${span}，资源流转仅展示边界快照`, 'resources')
  }
  for (const w of result.buffWindowHistory ?? []) {
    const { start, end, closedAt, sourceRowIdx, id } = w
    if (!Number.isFinite(start)) continue
    const issue = at(sourceRowIdx)
    const stop = Math.min(end ?? Infinity, closedAt ?? Infinity)
    if (stop < start) issue('P1', 'buff-time', 'Buff 窗口倒置', `${id} · ${time(start)} → ${time(stop)} 秒`, 'window', id)
    else if (Number.isFinite(end) && end > result.duration && Number.isFinite(result.duration) && Number.isInteger(sourceRowIdx)) {
      issue('P3', 'buff-tail', 'Buff 声明结束时间超出轴长', `${id} · ${time(end)} 秒，轴长 ${time(result.duration)} 秒，未计作额外命中`, 'window', id)
    }
  }
}

function inspectLayout(layout, at) {
  const { viewport, table, lanes, lastColumnRight, viewportRight, drawer, segmentTable, rowIndex } = layout
  const global = at(null)
  if (viewport > 0 && table > viewport * 3) global('P0', 'table-width', '轴表宽度超过视口三倍', `表 ${table}px，视口 ${viewport}px`, 'table')
  else if (viewport > 0 && lastColumnRight > viewportRight + 1) global('P2', 'last-column', '操作列在视口外', `右侧超出 ${Math.ceil(lastColumnRight - viewportRight)}px`, 'lastColumn')
  if (viewport > 0 && lanes > viewport) global('P1', 'lane-width', 'Buff 泳道宽于轴视口', `泳道 ${lanes}px，视口 ${viewport}px`, 'lanes')
  if (drawer > 0 && segmentTable > drawer + 1) at(rowIndex)('P1', 'drawer-width', '段表超出检查器可用宽度', `段表 ${segmentTable}px，可用 ${drawer}px`, 'segments')
}

/** 一次点击的只读快照。只有 DOM 采样层提供实际尺寸、重复文案次数和未提交控件的校验状态。 */
export function selectAxisHealth({ rows = [], result = {}, layout = {}, invalid = [], dirtyRow } = {}) {
  const issues = []
  const at = index => (priority, code, title, evidence, section, key) => {
    const rowIndex = Number.isInteger(index) && index >= 0 && index < rows.length ? index : null
    issues.push({ priority, code, title, evidence, rowIndex, section, key })
  }
  rows.forEach(({ row, settings, error, aggregateCount }, index) => {
    const report = at(index)
    if (error) report('P1', 'inspection-error', '本行检查未完成', error, 'settings')
    if (row.event || row.skill === '进战') return
    if (row.times != null && (!Number.isInteger(Number(row.times)) || Number(row.times) < 1)) {
      report('P0', 'invalid-input', '次数校验失败', `times=${row.times}，须为正整数`, 'times')
    }
    const hits = (result.rows?.[index]?.hitIndexes ?? []).map(i => result.hits?.[i]).filter(Boolean)
    if (settings) {
      inspectFields(row, settings, report)
      inspectCandidates(row, settings, hits, result.buffWindowHistory, report)
    }
    if (aggregateCount > 1 && !hits.some(hit => Number.isInteger(hit.segmentIndex))) {
      report('P1', 'aggregate', '分段表重复显示聚合占位', `“当前聚合结算”重复 ${aggregateCount} 次，未记录逐段伤害`, 'segments')
    }
  })
  for (const failure of invalid) at(failure.rowIndex)('P0', 'invalid-input', '输入校验失败', failure.message, 'invalid', failure.key)
  if (Number.isInteger(dirtyRow)) at(dirtyRow)('P2', 'unsaved', '资源覆盖尚未保存', '草稿尚未用于计算，定位后可以继续编辑', 'resources')
  inspectTiming(result, at)
  inspectLayout(layout, at)
  return issues.sort((a, b) => a.priority.localeCompare(b.priority) || (a.rowIndex ?? -1) - (b.rowIndex ?? -1))
}
