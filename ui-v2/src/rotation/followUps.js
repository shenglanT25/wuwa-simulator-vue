// 自动派生伤害的归属只认引擎记录的来源表：
//   result.autoSources = [[命中下标, 来源轴行, 'auto' | 'attach'], …]
//     · 'auto'   = expandAuto 生成协同/重复/落地派生事件时记录来源行（折枝墨鹤、蚀域等）
//     · 'attach' = 同一次施放追加段记录来源行（今汐 e42 → e41）
// 没有来源记录的命中一律不归属，按秒列为「来源未确认」，不计入任何施放行汇总。
export function selectFollowUps(rows, result) {
  const byIndex = new Map(rows.map(row => [row.rowIndex, row]))
  const sources = new Map((result?.autoSources ?? []).map(([position, rowIndex, kind]) => [position, { rowIndex, kind }]))
  const byRowIndex = new Map()
  const items = []
  const unattributed = []
  const unknownSeconds = new Map()
  for (const [position, hit] of (result?.hits ?? []).entries()) {
    if (hit.rowIdx != null) continue
    const source = sources.get(position)
    const owner = Number.isInteger(source?.rowIndex) ? byIndex.get(source.rowIndex) : undefined
    if (!owner) {
      unattributed.push(hit)
      const second = Math.floor(hit.t)
      if (!unknownSeconds.has(second)) unknownSeconds.set(second, { second, hits: [], total: 0 })
      const group = unknownSeconds.get(second)
      group.hits.push(hit)
      group.total += hit.dmg
      continue
    }
    if (!byRowIndex.has(owner.rowIndex)) {
      byRowIndex.set(owner.rowIndex, { rowIndex: owner.rowIndex, hits: [], total: 0, auto: 0, attach: 0, until: hit.t })
    }
    const bucket = byRowIndex.get(owner.rowIndex)
    bucket.hits.push(hit)
    bucket.total += hit.dmg
    bucket[source.kind] += 1
    bucket.until = Math.max(bucket.until, hit.t)
    items.push({ hit, ownerRowIndex: owner.rowIndex, kind: source.kind })
  }
  for (const bucket of byRowIndex.values()) {
    bucket.hits.sort((a, b) => a.t - b.t || (a.idx ?? 0) - (b.idx ?? 0))
    bucket.count = bucket.hits.length
    // 轴末取最后一步时间，与原版 endT 同口径；战斗时长（扣除进战前的时间）另算。
    bucket.until = bucket.hits.at(-1)?.t ?? bucket.until
  }
  items.sort((a, b) => a.hit.t - b.hit.t || (a.hit.idx ?? 0) - (b.hit.idx ?? 0))
  return { byRowIndex, items, unattributed, unknownSeconds: [...unknownSeconds.values()].sort((a, b) => a.second - b.second) }
}