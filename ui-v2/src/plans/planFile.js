import { normalizeResourceStateOverridesInput } from '../engine/bridge.js'
import { isValidEventRow } from '../rotation/axisEvent.js'
import { normalizeSegmentInput } from '../rotation/skillSegmentPlan.js'
import { normalizeOverrideMap } from '../rotation/skillSegmentOverrides.js'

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

export function planNote(value) {
  if (value == null) return ''
  if (typeof value !== 'string') throw new Error('方案备注格式错误')
  if (value.length > 500) throw new Error('方案备注不能超过 500 个字符')
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw new Error('方案备注包含不支持的字符')
  return value.trim()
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

export function normalizePlanSnapshot(value) {
  if (!isRecord(value) || !validInput(value.input)) throw new Error('方案缺少有效的计算输入')
  if (value.source !== null && typeof value.source !== 'string') throw new Error('方案来源格式错误')
  const input = normalizeResourceStateOverridesInput(normalizeSegmentInput(value.input))
  // 技能帧表覆盖（parallel/skill-segments-frame-editor）：随方案/工作区往返，导入时统一校验 ——
  // 结构（键必须 chr|code、值必须带合法 segments）、危险键（__proto__/constructor/prototype）、
  // 非有限数、以及 2 MiB 上限都由 normalizeOverrideMap 一处拦（与编辑器/桥接同一份规则）。
  if (input.skillSegmentOverrides !== undefined) {
    const overrides = normalizeOverrideMap(input.skillSegmentOverrides)
    if (Object.keys(overrides).length) input.skillSegmentOverrides = overrides
    else delete input.skillSegmentOverrides
  }
  return { input, source: value.source }
}

function checkSnapshot(value) {
  return normalizePlanSnapshot(value)
}

export function readPlan(value) {
  if (value?.schema !== planSchema) throw new Error('请选择受支持的方案或基准轴卡')
  const note = planNote(value.note ?? '')
  return { name: planName(value.name), note, ...checkSnapshot(value) }
}

export function encodePlan(name, snapshot, note = '') {
  const cleanNote = planNote(note)
  return JSON.stringify({
    schema: planSchema, name: planName(name), ...(cleanNote ? { note: cleanNote } : {}), ...checkSnapshot(snapshot),
  }, null, 2)
}

export function readWorkspace(text) {
  const value = readJson(text)
  if (value?.version !== 1 || !Array.isArray(value.plans)) throw new Error('工作区存档格式错误')
  const plans = value.plans.map(plan => ({ name: planName(plan.name), note: planNote(plan.note ?? ''), ...checkSnapshot(plan) }))
  if (new Set(plans.map(plan => plan.name)).size !== plans.length) throw new Error('工作区有重名方案')
  const { active } = value
  if (active !== null && !plans.some(plan => plan.name === active)) throw new Error('工作区缺少当前方案')
  const activePreset = value.activePreset == null ? null : (typeof value.activePreset === 'string' ? value.activePreset : null)
  return { active, activePreset, plans, draft: checkSnapshot(value.draft) }
}
