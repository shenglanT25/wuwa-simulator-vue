// 行检查器「资源流转 / Buff 流转」的纯选择器（无 Vue、无引擎依赖，便于单测）。
//
// 数据来源：
//   · 资源流转 —— `rowSettings().resourceStates`（= `DATA_STATES[角色].res` ＋ `stack.*` 的合并声明；
//     res/stack 同键只保留 res 一行，通用套装块按生产 `Mech.genDefOf` 口径合并）
//     ＋ `resourceStateRecords`（= `result.resourceStateLedger` 里本行的记录，可能多条，按行号聚合）
//     ＋ `resourceStateOverrides`（= `row.resourceStateOverrides` 用户显式覆盖）。
//   · Buff 流转 —— `result.buffWindowHistory`（ui-v2 构建旁路的全程窗口历史）。
//
// 三条口径（别在组件里再分叉）：
//   ① 「本行」= 引擎账本里的 `rowIndex`；来源行窗口 = `sourceRowIdx` 相同，
//      「本行续窗」= `rowHits` 里出现本行（静态条目被本行续窗，来源在更早的行）。
//   ② 覆盖值一律**按资源上限夹过**（保存时 `parseRowOverrides` 已经夹过；这里只显示）。
//   ③ 关闭原因原样返回枚举，中文文案在 `closeReasonLabel`；不可识别的值不猜，回落到原文。

/** 资源覆盖的输入草稿：`{ before: {key: '值'}, after: {...} }`（空串 = 不覆盖）。 */
export function overrideDraft(overrides) {
  const draft = { before: {}, after: {} }
  for (const kind of ['before', 'after']) {
    for (const [key, value] of Object.entries(overrides?.[kind] ?? {})) draft[kind][key] = String(value)
  }
  return draft
}

/** 覆盖草稿 → `row.resourceStateOverrides`（空值不写键；全空 ⇒ 返回 null = 删除该字段）。 */
export function overridePayload(draft) {
  const out = {}
  for (const kind of ['before', 'after']) {
    const map = {}
    for (const [key, value] of Object.entries(draft?.[kind] ?? {})) {
      if (value === '' || value == null) continue
      const num = Number(value)
      if (!Number.isFinite(num)) continue
      map[key] = num
    }
    if (Object.keys(map).length) out[kind] = map
  }
  return Object.keys(out).length ? out : null
}

/** 本行资源流转：声明的每条资源一行，聚合本行的所有记录。 */
export function selectResourceFlow(settings, { includeInternal = false, onlyChanged = false } = {}) {
  const decl = settings?.resourceStates
  const declRows = Array.isArray(decl?.rows) ? decl.rows : []
  const chr = decl?.chr ?? ''
  const records = Array.isArray(settings?.resourceStateRecords) ? settings.resourceStateRecords : []
  const overrides = settings?.resourceStateOverrides ?? null
  const beforeMap = overrides?.before && typeof overrides.before === 'object' && !Array.isArray(overrides.before) ? overrides.before : {}
  const afterMap = overrides?.after && typeof overrides.after === 'object' && !Array.isArray(overrides.after) ? overrides.after : {}
  const rows = []
  for (const item of declRows) {
    if (!includeInternal && item.internal) continue
    let before = null, after = null, delta = 0
    let manualBefore = false, manualAfter = false, ignored = false
    for (const record of records) {
      const b = record.before?.[chr]?.[item.key]
      const a = record.after?.[chr]?.[item.key]
      if (before == null && b != null) before = b
      if (a != null) after = a
      delta += record.delta?.[chr]?.[item.key] ?? 0
      if ((record.manualBefore ?? []).includes(item.key)) manualBefore = true
      if ((record.manualAfter ?? []).includes(item.key)) manualAfter = true
      if ((record.ignoredBefore ?? []).includes(item.key) || (record.ignoredAfter ?? []).includes(item.key)) ignored = true
    }
    const overrideBefore = Object.hasOwn(beforeMap, item.key) ? beforeMap[item.key] : null
    const overrideAfter = Object.hasOwn(afterMap, item.key) ? afterMap[item.key] : null
    const changed = (before != null && after != null && before !== after) || Math.abs(delta) > 1e-9
    if (onlyChanged && !changed && overrideBefore == null && overrideAfter == null) continue
    rows.push({
      key: item.key, label: item.label, max: item.max, flag: !!item.flag, internal: !!item.internal,
      fromStack: !!item.fromStack,
      before, after, delta, changed, manualBefore, manualAfter, ignored,
      overrideBefore, overrideAfter,
    })
  }
  // 覆盖里有、声明里没有的键必须可见：它们来自换角色/旧卡/手改 JSON，
  // parseRowOverrides 会 fail-closed，面板负责给用户一条清除出路（N4/N5）。
  const declaredKeys = new Set(declRows.map(item => item.key))
  const overrideKeys = new Set()
  for (const key of [...Object.keys(beforeMap), ...Object.keys(afterMap)]) {
    if (!declaredKeys.has(key)) overrideKeys.add(key)
  }
  for (const key of overrideKeys) {
    const overrideBefore = Object.hasOwn(beforeMap, key) ? beforeMap[key] : null
    const overrideAfter = Object.hasOwn(afterMap, key) ? afterMap[key] : null
    rows.push({
      key, label: key, max: null, flag: false, internal: false, fromStack: false,
      before: null, after: null, delta: 0, changed: false,
      manualBefore: overrideBefore != null, manualAfter: overrideAfter != null,
      ignored: true, overrideOnly: true, overrideBefore, overrideAfter,
    })
  }
  return rows
}

/** Buff 流转：本行来源窗口（own）+ 本行续窗（touched），按开始时刻稳定排序。 */
export function selectBuffFlow(windows, rowIndex) {
  const own = [], touched = []
  if (!Array.isArray(windows) || !Number.isInteger(rowIndex)) return { own, touched }
  for (const window of windows) {
    if (!window) continue
    if (window.sourceRowIdx === rowIndex) own.push(window)
    else if ((window.rowHits ?? []).some(hit => hit?.rowIdx === rowIndex)) touched.push(window)
  }
  const byStart = (a, b) => (Number(a.start) || 0) - (Number(b.start) || 0) || (a.sequence ?? 0) - (b.sequence ?? 0)
  return { own: own.sort(byStart), touched: touched.sort(byStart) }
}

/** 关闭原因 → 人话。`delete` 不细分调用点（拿不到来源就如实写「清理」）。 */
export function closeReasonLabel(reason) {
  switch (String(reason ?? '')) {
    case 'expire': return '自然到期'
    case 'refresh': return '同 id 重新触发（覆盖）'
    case 'off': return '规则撤销（off）'
    case 'delete': return '清理（delete）'
    case 'end_of_axis': return '轴结束仍开着'
    case '': return '未闭合（无终态）'
    default: return String(reason)
  }
}

/** 资源列语义标签：这一列到底进不进倍率 / 是不是只开门。 */
export function resourceKindLabel(kind) {
  switch (String(kind ?? '')) {
    case 'mult': return '进倍率'
    case 'layers': return '规则读层数'
    case 'gate': return '门槛（只开门）'
    default: return '自动累积'
  }
}