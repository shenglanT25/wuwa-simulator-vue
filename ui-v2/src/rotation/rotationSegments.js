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
    for (const row of segment) next.push({ ...structuredClone(row), t: Number((row.t + span * i).toFixed(2)) })
  }
  return sorted(next)
}
