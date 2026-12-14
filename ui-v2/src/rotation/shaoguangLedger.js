// shg 来自原版的来源命中，shgSpend 在该命中入账后、韶光折算前记录。
// 同刻按命中账本顺序读取。上一次扣除所在命中的获得属于下一轮。
export function selectShaoguangLedger(result, hitIndex) {
  const hit = result.hits[hitIndex]
  const spend = hit?.shgSpend
  if (!spend) return null

  const sources = []
  let previousPool = 0
  for (let i = 0; i < hitIndex; i++) {
    const source = result.hits[i]
    if (source.shgSpend) {
      sources.length = 0
      previousPool = source.shgSpend.pool
    }
    for (const gain of source.shg ?? []) {
      previousPool = gain.pool
      const rowIndex = Number.isInteger(source.rowIdx) && result.rows[source.rowIdx]?.hitIndexes.includes(i)
        ? source.rowIdx : null
      sources.push({ ...gain, chr: source.chr, skill: source.sid, name: source.name, t: source.t, rowIndex, hitIndex: i })
    }
  }
  return {
    manual: spend.manual,
    accumulated: spend.manual ? previousPool : spend.pool + spend.use,
    before: spend.pool + spend.use,
    used: hit.detail?.blocked ? 0 : spend.use,
    spent: spend.use,
    after: spend.pool,
    sources,
    gainedAfter: hit.shg ?? [],
  }
}
