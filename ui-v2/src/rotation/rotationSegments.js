import { clonePlain } from '../utils/clonePlain.js'
import { normalizeSegmentRowFields } from './skillSegmentPlan.js'

const sorted = rows => [...rows].sort((a, b) => a.t - b.t)

export function sortRowsByTime(rows) {
  return sorted(rows)
}

export function copySegmentRows(rows, from, to, count, gap) {
  if (![from, to, count].every(Number.isInteger) || from < 1 || to < from || to > rows.length ||
    count < 2 || count > 50 || !Number.isFinite(gap) || gap < 0) throw new RangeError('请输入有效的段落、次数和间隔')
  const segment = rows.slice(from - 1, to)
  const times = segment.map(row => row.t)
  const span = Math.max(...times) - Math.min(...times) + gap
  const next = [...rows]
  for (let i = 1; i < count; i++) {
    for (const row of segment) next.push({ ...normalizeSegmentRowFields(clonePlain(row)), t: Number((row.t + span * i).toFixed(2)) })
  }
  return sorted(next)
}

// 通用时间区间复制：取 [from, to) 内的行（技能 / 事件 / 标记一视同仁），
// 保持段内相对间隔，把区间起点映射到 `anchorStart`，再按 `span + gap` 逐个衔接。
// `count` 是**总份数（含原段）**，与 copySegmentRows 的“总份数”口径一致。
// 只读 `t`，不认步号、不写回原数组；同刻稳定排序（ES 稳定 sort）。
export function copyRowsInTimeRange(rows, from, to, count, gap, anchorStart) {
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) throw new RangeError('请输入有效的时间区间')
  if (!Number.isInteger(count) || count < 2 || count > 50) throw new RangeError('复制份数须为 2–50 的整数')
  if (!Number.isFinite(gap) || gap < 0) throw new RangeError('间隔须为非负数字')
  if (!Number.isFinite(anchorStart)) throw new RangeError('请输入有效的副本起点')
  const segment = rows.filter(row => Number.isFinite(row.t) && row.t >= from && row.t < to)
  if (!segment.length) return sorted([...rows])
  const span = to - from
  const next = [...rows]
  for (let copy = 1; copy < count; copy++) {
    const base = anchorStart + (copy - 1) * (span + gap)
    for (const row of segment) next.push({ ...normalizeSegmentRowFields(clonePlain(row)), t: Number((base + (row.t - from)).toFixed(2)) })
  }
  return sorted(next)
}
