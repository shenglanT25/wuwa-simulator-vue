// 资源异常的纯选择器（无 Vue、无引擎依赖，便于单测）。
//
// 数据来源只有一个：`result.resourceAnomalies`（判定在 `ui-v2/build/resourceAnomalySource.js` 一处做）。
// 这里只负责「把判定结果翻译成人话 / 拼处置草稿」，**不重新判**任何一条规则：
//   ① 生成行（生成量未知）= `genRows[行号]`（标签，不是异常）；
//   ② 阻塞异常 = `blocking && !resolved`（消耗方/消耗全部/阈值未达/未知生成未被消耗）；
//   ③ 非阻塞提示 = `!blocking && note`（已知量已够 / 已达阈值 / 线性读者自动加）。
export function anomalyKindLabel(kind) {
  if (kind === 'consumeAll') return '消耗方（消耗全部）'
  if (kind === 'passive') return '被动方（阈值）'
  if (kind === 'linear') return '被动方（线性）'
  return '消耗方'
}

/** 一条异常的人话摘要。 */
export function anomalySummary(item) {
  if (!item) return ''
  const known = item.knownAmount == null ? '—' : String(item.knownAmount)
  if (item.kind === 'passive' || item.kind === 'linear') {
    const threshold = item.threshold == null ? '' : `／阈值 ${item.threshold}`
    return `${item.label}：已知量 ${known}${threshold}（生成量未知）`
  }
  const cap = item.cap == null ? '全部' : `${item.cap}`
  return `${item.label}：本行消耗 ${item.actual ?? '—'}／固定 ${cap}，已知量 ${known}`
}

/** 三个选择的具体数量（满消耗 / 按已知量）。 */
export function fixOptions(item) {
  const full = item?.fullAmount ?? item?.max ?? null
  return { full: full, known: item?.knownAmount ?? 0 }
}

export function fixedSummary(item) {
  if (!item?.fixed) return ''
  if (item.fixed.mode === 'manual') return `手填总消耗 ${item.fixed.amount}`
  if (item.fixed.mode === 'known') return '按已知量消耗'
  return `满消耗 ${item.fixed.amount ?? item.fullAmount ?? '—'}`
}

/** 行的处置草稿（回填输入框用）：{ [资源键]: { mode, amount } } */
export function fixDraftMap(fixes) {
  const out = {}
  for (const fix of Array.isArray(fixes) ? fixes : []) out[fix.res] = { mode: fix.mode, amount: fix.amount ?? '' }
  return out
}

/** 增/改一条处置草稿（一次确认只解决当前这一条事件；同资源覆盖旧选择）。 */
export function withFix(fixes, res, entry) {
  const list = (Array.isArray(fixes) ? fixes : []).filter(fix => fix.res !== res)
  if (!entry) return list
  const next = entry.mode === 'manual'
    ? { res, mode: 'manual', amount: Number(entry.amount) }
    : { res, mode: entry.mode }
  // sig = 确认时的事件指纹：上游生成/消耗一变，旧确认自动失效（判定层比对）
  if (entry.sig) next.sig = String(entry.sig)
  list.push(next)
  return list
}

/** 阻塞异常（条状区徽章、轴行状态同一口径）。 */
export function blockingAnomalies(data) {
  return (Array.isArray(data?.items) ? data.items : []).filter(item => item.blocking && !item.resolved)
}

/** 非阻塞「部分生成未知」提示。 */
export function noteAnomalies(data) {
  return (Array.isArray(data?.items) ? data.items : []).filter(item => !item.blocking && item.note)
}

/** 某一行要显示的东西：异常条目 + 生成量未知的标签。 */
export function rowAnomalyView(data, rowIndex) {
  return {
    items: (data?.byRow ?? {})[rowIndex] ?? [],
    gen: (data?.genRows ?? {})[rowIndex] ?? [],
  }
}

/** 条状区文案：先报阻塞条数，再报非阻塞提示条数。 */
export function anomalyBarText(data) {
  const blocking = blockingAnomalies(data).length
  const notes = noteAnomalies(data).length
  const parts = []
  if (blocking) parts.push(`资源异常 ${blocking} 项待处置`)
  if (notes) parts.push(`部分生成未知 ${notes} 项（已自动处理）`)
  return parts.join(' · ')
}