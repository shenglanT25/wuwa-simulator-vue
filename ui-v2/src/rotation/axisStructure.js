import { normalizeAxisTiming } from './axisTiming.js'

function rowTime(row) {
  const value = Number(row?.t)
  return Number.isFinite(value) && value >= 0 ? value : null
}

function actualRange(rows, start, end) {
  const times = rows.map(rowTime).filter(time => time !== null && time >= start && time < end)
  return times.length ? { start: Math.min(...times), end: Math.max(...times), rowCount: times.length } : null
}

// 复制段只保留实际存在的行：空段消失，部分删除收缩到剩余行的最小/最大时间。
// 段按实际起点稳定排序后重新编号；行数与时间范围始终来自同一批实际行。
export function deriveCopySegments(rows, timing) {
  const list = Array.isArray(rows) ? rows : []
  const segments = normalizeAxisTiming(timing).loopSegments
  if (!Array.isArray(segments)) return []
  return segments.flatMap(segment => {
    const range = actualRange(list, segment.start, segment.end)
    return range ? [range] : []
  }).sort((a, b) => a.start - b.start)
    .map((range, index) => ({ ...range, index }))
}

// 所有行编辑共用同一同步口：元数据也随实际行收缩/消失，历史快照仍保存完整 input。
export function syncAxisStructure(input, rows) {
  const segments = input?.axisTiming?.loopSegments
  if (!Array.isArray(segments)) return { rows }
  const loopSegments = deriveCopySegments(rows, input.axisTiming)
    .map(({ start, end, rowCount }) => ({ start, end, rowCount }))
  return { rows, axisTiming: { ...input.axisTiming, loopSegments } }
}

export function openStepRangeError(rows, start, end) {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return '起止步须为整数'
  if (start < 1 || end > rows.length) return `起止步须在 1–${rows.length} 步内`
  if (start >= end) return '结束步须大于起始步'
  if (end - start < 2) return '开区间内至少包含一步'
  return ''
}

export function deleteOpenStepRange(input, start, end) {
  const rows = input?.rows ?? []
  const error = openStepRangeError(rows, start, end)
  if (error) return { ok: false, error }
  const deletedSteps = []
  const nextRows = rows.filter((row, index) => {
    const step = index + 1
    if (step <= start || step >= end) return true
    deletedSteps.push(step)
    return false
  })
  if (!deletedSteps.length) return { ok: false, error: '开区间内没有可删除的轴行' }
  const label = `删除第 ${deletedSteps[0]}–${deletedSteps.at(-1)} 步（开区间 ${start}–${end}）`
  return { ok: true, ...syncAxisStructure(input, nextRows), label }
}

export function deleteCopySegment(input, segmentIndex) {
  const segments = deriveCopySegments(input?.rows, input?.axisTiming)
  const segment = segments[segmentIndex]
  if (!segment) return { ok: false, error: '复制段已不存在，请刷新后重试' }
  const nextRows = (input.rows ?? []).filter(row => {
    const time = rowTime(row)
    return time === null || time < segment.start || time > segment.end
  })
  return {
    ok: true,
    ...syncAxisStructure(input, nextRows),
    label: `删除复制段 ${segmentIndex + 1}（${segment.rowCount} 步）`,
  }
}
