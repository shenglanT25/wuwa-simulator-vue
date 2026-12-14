import { copyLoopSegment, normalizeAxisTiming, previewLoopCopy } from './axisTiming.js'
import { clonePlain } from '../utils/clonePlain.js'
import { normalizeSegmentRowFields } from './skillSegmentPlan.js'

export function editRow(source, action, key, keys, keyOf, replaceRows) {
  const index = source.findIndex(row => keyOf(row) === key)
  if (index < 0) return false
  const next = [...source]
  if (action === 'copy') {
    next.splice(index + 1, 0, normalizeSegmentRowFields(clonePlain(source[index])))
  } else if (action === 'delete') {
    next.splice(index, 1)
  } else if (action === 'up' || action === 'down') {
    const target = index + (action === 'up' ? -1 : 1)
    if (target < 0 || target >= next.length) return false
    // 引擎按时刻排事件。交换两步所在的时刻，调序才会进入计算。
    next[index] = { ...source[target], t: source[index].t }
    next[target] = { ...source[index], t: source[target].t }
    keys.set(next[index], keyOf(source[target]))
    keys.set(next[target], key)
  } else {
    return false
  }
  const labels = { copy: `复制第 ${index + 1} 步`, delete: `删除第 ${index + 1} 步`, up: `上移第 ${index + 1} 步`, down: `下移第 ${index + 1} 步` }
  return replaceRows(next, labels[action])
}

export function deleteManyRows(rows, rowKeys, keyOf, replaceRows) {
  const selected = new Set(rowKeys)
  const next = rows.filter(row => !selected.has(keyOf(row)))
  if (next.length === rows.length) return false
  return replaceRows(next, `批量删除 ${rows.length - next.length} 步`)
}

export function copyLoopAtomically(input, timing, replaceAxis, error) {
  if (!input) return { ok: false, error: '当前没有输出轴' }
  const preview = previewLoopCopy(input.rows, timing)
  if (!preview.valid) return { ok: false, error: '循环区间内须有轴行，循环总份数须为 2–50 的整数且间隔非负' }
  const plan = normalizeAxisTiming(timing)
  const count = preview.copies
  const oldRows = new Set(input.rows)
  const oldEnd = Math.max(-1, ...input.rows.map(row => Number(row.t) || 0))
  try {
    const rows = copyLoopSegment(input.rows, plan, count, plan.gap)
    const added = rows.filter(row => !oldRows.has(row))
    if (!added.length) return { ok: false, error: '循环区间内没有可复制的轴行' }
    const duration = plan.loop.end - plan.loop.start
    const segments = Array.from({ length: preview.addedCopies }, (_, index) => ({
      start: preview.anchor + index * (duration + plan.gap),
      end: preview.anchor + index * (duration + plan.gap) + duration,
    }))
    const previousSegments = normalizeAxisTiming(input.axisTiming).loopSegments ?? []
    const axisTiming = { ...plan, loopSegments: [...previousSegments, ...segments] }
    if (!replaceAxis({ rows, axisTiming }, '循环复制')) return { ok: false, error: error.value }
    return { ok: true, copies: count, addedRows: added.length, from: oldEnd,
      to: Math.max(...rows.map(row => Number(row.t) || 0)), firstRow: added[0] }
  } catch (cause) {
    error.value = cause.message
    return { ok: false, error: cause.message }
  }
}
