import { isValidEventRow } from '../rotation/axisEvent.js'

export const storageKey = 'ww-ui-v2-workspace/1'
export const maxFileBytes = 2 * 1024 * 1024
const planSchema = 'ww-ui-v2-plan/1'
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function readJson(text) {
  return JSON.parse(text.replace(/^\uFEFF/, ''), (key, value) => {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('文件包含不支持的字段')
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('文件包含非有限数值')
    return value
  })
}

export function planName(value) {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name || name.length > 60 || /[\u0000-\u001f]/.test(name)) throw new Error('方案名需为 1–60 个可见字符')
  return name
}

function validInput(input) {
  if (!isRecord(input) || input.version !== 1 || !Array.isArray(input.rows)) return false
  if (input.rows.some(row => !isRecord(row) || (!isValidEventRow(row) &&
    (!Number.isFinite(row.t) || !row.chr || typeof row.skill !== 'string' || !row.skill)))) return false
  if (input.cardPanels === undefined && input.cardChain === undefined) return true
  return isRecord(input.cardPanels) && isRecord(input.cardChain) && typeof input.cardChain.key === 'string' &&
    Object.hasOwn(input.cardPanels, input.cardChain.key) && Number.isInteger(input.cardChain.value) &&
    input.cardChain.value >= 0 && input.cardChain.value <= 6 && Object.values(input.cardPanels).every(panel =>
      isRecord(panel) && (panel.live === true || (isRecord(panel.spec) && Array.isArray(panel.spec.slots))))
}

function checkSnapshot(value) {
  if (!isRecord(value) || !validInput(value.input)) throw new Error('方案缺少有效的计算输入')
  if (value.source !== null && typeof value.source !== 'string') throw new Error('方案来源格式错误')
  return { input: value.input, source: value.source }
}

export function readPlan(value) {
  if (value?.schema !== planSchema) throw new Error('请选择受支持的方案或基准轴卡')
  return { name: planName(value.name), ...checkSnapshot(value) }
}

export function encodePlan(name, snapshot) {
  return JSON.stringify({ schema: planSchema, name: planName(name), ...checkSnapshot(snapshot) }, null, 2)
}

export function readWorkspace(text) {
  const value = readJson(text)
  if (value?.version !== 1 || !Array.isArray(value.plans)) throw new Error('工作区存档格式错误')
  const plans = value.plans.map(plan => ({ name: planName(plan.name), ...checkSnapshot(plan) }))
  if (new Set(plans.map(plan => plan.name)).size !== plans.length) throw new Error('工作区有重名方案')
  const { active } = value
  if (active !== null && !plans.some(plan => plan.name === active)) throw new Error('工作区缺少当前方案')
  return { active, plans, draft: checkSnapshot(value.draft) }
}
