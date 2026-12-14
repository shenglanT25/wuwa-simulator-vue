// 技能分段轴行字段：统一归一化、互斥与序列化清洗。
// 规格 = 机制交流/114 §2.4 / §2.5；这里只负责 UI 输入和存档形状，不参与伤害计算。
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function segmentCountOf(skill) {
  const steps = skill?.segments?.steps
  return Array.isArray(steps) ? steps.length : 0
}

function integerList(value, count) {
  if (!Array.isArray(value)) return []
  const limit = Number.isInteger(count) && count >= 0 ? count : Infinity
  return [...new Set(value.filter(index => typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < limit))]
}

function nonNegativeNumber(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

/** 空对象、空数组、null/undefined 都视为未设置；only 与 skip 同存时 only 优先。 */
export function normalizeSegPlan(value, count) {
  if (!isRecord(value)) return undefined
  const plan = {}
  const only = integerList(value.only, count)
  const skip = only.length ? [] : integerList(value.skip, count)
  if (only.length) plan.only = only
  if (skip.length) plan.skip = skip
  if (value.cancelAfter != null && value.cancelAfter !== '' && !only.length && Number.isInteger(Number(value.cancelAfter)) && Number(value.cancelAfter) >= 0 &&
    (!Number.isInteger(count) || Number(value.cancelAfter) < count)) plan.cancelAfter = Number(value.cancelAfter)
  if (value.at === 'first' || value.at === 'last') plan.at = value.at
  const keepOnSwitch = integerList(value.keepOnSwitch, count)
  if (keepOnSwitch.length) plan.keepOnSwitch = keepOnSwitch
  return Object.keys(plan).length ? plan : undefined
}

/** mode 不写死；lingerFrames 只在 frames 模式保留，leaveFrame 可空，keepPendingSegments 为布尔。 */
export function normalizeSwitchPolicy(value) {
  if (!isRecord(value)) return undefined
  const policy = {}
  if (['remainingAction', 'frames', 'none'].includes(value.mode)) policy.mode = value.mode
  if (policy.mode === 'frames') {
    const lingerFrames = nonNegativeNumber(value.lingerFrames)
    if (lingerFrames !== null) policy.lingerFrames = lingerFrames
  }
  const leaveFrame = nonNegativeNumber(value.leaveFrame)
  if (leaveFrame !== null) policy.leaveFrame = leaveFrame
  if (value.keepPendingSegments === true) policy.keepPendingSegments = true
  return Object.keys(policy).length ? policy : undefined
}

/** 段多选的生产件互斥口：选 only 清 skip，选 skip 清 only。 */
export function toggleSegmentSelection(plan, field, index, count) {
  if (!['only', 'skip'].includes(field) || !Number.isInteger(index) || index < 0 ||
    (Number.isInteger(count) && index >= count)) return normalizeSegPlan(plan, count)
  const next = normalizeSegPlan(plan, count) ?? {}
  const selected = new Set(next[field] ?? [])
  if (selected.has(index)) selected.delete(index)
  else selected.add(index)
  delete next[field]
  delete next[field === 'only' ? 'skip' : 'only']
  if (selected.size) next[field] = [...selected].sort((left, right) => left - right)
  return Object.keys(next).length ? next : undefined
}

/** 轴行进入存档/导出/复制前的统一清洗；未设置时不写键。 */
export function normalizeSegmentRowFields(row, count) {
  if (!isRecord(row)) return row
  const next = { ...row }
  const segPlan = normalizeSegPlan(row.segPlan, count)
  const switchPolicy = normalizeSwitchPolicy(row.switchPolicy)
  if (segPlan) next.segPlan = segPlan
  else delete next.segPlan
  if (switchPolicy) next.switchPolicy = switchPolicy
  else delete next.switchPolicy
  return next
}

export function normalizeSegmentInput(input) {
  if (!isRecord(input) || !Array.isArray(input.rows)) return input
  return { ...input, rows: input.rows.map(row => normalizeSegmentRowFields(row)) }
}
