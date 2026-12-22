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

/** 资源净变化：只报告逐行引擎快照能证明的变化，不把净增/净减冒充生成或消耗事件。 */
export function selectResourceChanges(records, { rowIndex, includeInternal = false, names = new Map(), declarations = new Map() } = {}) {
  const changes = []
  for (const record of Array.isArray(records) ? records : []) {
    if (Number.isInteger(rowIndex) && record?.rowIndex !== rowIndex) continue
    const before = record.before && typeof record.before === 'object' ? record.before : {}
    const after = record.after && typeof record.after === 'object' ? record.after : {}
    const delta = record.delta && typeof record.delta === 'object' ? record.delta : {}
    const writeMeta = new Map((record.writes ?? []).filter(write => write?.actor && write?.key)
      .map(write => [`${write.actor}\u0000${write.key}`, write]))
    for (const actor of new Set([...Object.keys(before), ...Object.keys(after), ...Object.keys(delta)])) {
      const oldValues = before[actor] ?? {}, newValues = after[actor] ?? {}, deltas = delta[actor] ?? {}
      for (const key of new Set([...Object.keys(oldValues), ...Object.keys(newValues), ...Object.keys(deltas)])) {
        const from = oldValues[key] ?? null, to = newValues[key] ?? null
        const amount = Number(deltas[key] ?? (from != null && to != null ? to - from : 0))
        if (!Number.isFinite(amount) || Math.abs(amount) < 1e-9) continue
        const declaration = actor === record.chrName
          ? (declarations instanceof Map ? declarations.get(key) : declarations?.[key]) : null
        const write = writeMeta.get(`${actor}\u0000${key}`)
        const internal = declaration?.internal === true || write?.internal === true
          || (actor !== record.chrName && /(?:At|Until|Icd|Done|Gen|Start|End|Prev|Last)$/.test(String(key)))
        if (!includeInternal && internal) continue
        changes.push({
          id: `${record.rowIndex}:${record.t}:${actor}:${key}`,
          rowIndex: Number.isInteger(record.rowIndex) ? record.rowIndex : null,
          start: Number.isFinite(record.t) ? record.t : null,
          end: Number.isFinite(record.lastT) ? record.lastT : null,
          actor, actorName: names.get(actor) ?? actor, key,
          label: declaration?.label ?? write?.label ?? '资源名称未记录',
          before: from, after: to, delta: amount,
          type: 'net-change', typeLabel: '净变化（生成／消耗类型未记录）',
          source: record.derived ? '派生行账本' : '轴行账本',
        })
      }
    }
  }
  return changes.sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity)
    || (a.rowIndex ?? Infinity) - (b.rowIndex ?? Infinity) || a.actor.localeCompare(b.actor, 'zh-CN')
    || a.key.localeCompare(b.key, 'zh-CN'))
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
    case 'refresh': return '同一 Buff 重新触发'
    case 'overwrite': return '已被新实例覆盖'
    case 'off': return '已规则撤销'
    case 'delete': return '已清理'
    case 'end_of_axis': return '轴结束仍开着'
    case '': return '未闭合（无终态）'
    default: return '关闭原因未记录'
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

// ★ K1（parallel/dmg-queue-k1-pilot）：**牌型队列的只读读法**（纯选择器，无 Vue、无引擎依赖）。
//
// 数据来源：`settings.seq`（= 引擎 `result.seq[本行角色]`，只含声明了 `types` 的 K1 队列）。
// 口径：
//   ① **最左 = 最早获得**（队列是 FIFO；满了左移一格 = 最左那张被移除）；
//   ② `unknown`（默认 `?`）= **牌型未知**的占位（原文没给初始牌型的场合不编，界面上也照实显示）；
//   ③ 只做展示，不回写、不解析成数值 —— 覆盖/保存仍走 `resourceStateOverrides`（队列不在覆盖面内）。
export function selectQueueFlow(seq) {
  if (!seq || typeof seq !== 'object') return []
  const lines = []
  for (const [list, spec] of Object.entries(seq)) {
    if (!spec || !Array.isArray(spec.entries)) continue
    const unknown = String(spec.unknown ?? '?')
    const entries = spec.entries.map(item => String(item))
    const counts = {}
    for (const type of spec.types ?? []) counts[type] = 0
    for (const entry of entries) counts[entry] = (counts[entry] ?? 0) + 1
    lines.push({
      list,
      max: spec.max ?? null,
      types: (spec.types ?? []).map(String),
      unknown,
      entries,
      n: entries.length,
      counts,
      unknownCount: counts[unknown] ?? 0,
      front: entries.length ? entries[0] : '',
      text: `${list} ${entries.length}/${spec.max ?? '?'}：${entries.map(item => (item === unknown ? '?' : item)).join(' ') || '（空）'}`,
    })
  }
  return lines
}

/** 牌型队列的一行摘要（面板标题栏用）。 */
export function queueFlowSummary(lines) {
  const list = Array.isArray(lines) ? lines : []
  if (!list.length) return ''
  return list.map(line => `${line.list} ${line.n}/${line.max ?? '?'}`).join(' · ')
}