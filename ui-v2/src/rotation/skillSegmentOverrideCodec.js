// 技能帧表本地覆盖的纯编解码层：键、结构归一化、全量 JSON 与坏键诊断。
// 存储事务由 skillSegmentOverrides.js 负责；这里不碰 localStorage，便于单独测试。
import { cloneSegments } from './skillSegmentFrames.js'
import { validateSegments } from './skillSegmentValidation.js'

export const overrideStorageKey = 'ww-skill-segment-overrides/1'
export const overrideSchema = 'ww-skill-segment-overrides/1'
export const maxOverrideBytes = 2 * 1024 * 1024
const dangerousKeys = ['__proto__', 'constructor', 'prototype']
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const bytesOf = text => (typeof TextEncoder === 'function' ? new TextEncoder().encode(text).length : text.length * 2)

/** `chr|code` 覆盖键：chr = 轴行/队伍里的角色键（拼音键或中文名），code = 技能 id。 */
export function overrideKeyOf(chr, code) {
  const chrKey = typeof chr === 'string' ? chr.trim() : ''
  const skillCode = typeof code === 'string' ? code.trim() : ''
  if (!chrKey || !skillCode) throw new Error('技能帧表覆盖需要角色键与技能 id')
  if (chrKey.includes('|') || skillCode.includes('|')) throw new Error('技能帧表覆盖键不能含 |')
  return `${chrKey}|${skillCode}`
}

export function splitOverrideKey(key) {
  const parts = String(key).split('|')
  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) return null
  return { chr: parts[0].trim(), code: parts[1].trim() }
}

function normalizeEntry(key, entry) {
  if (!isRecord(entry)) throw new Error(`技能帧表覆盖项必须是对象：${key}`)
  const label = `帧表覆盖无效（${key}）`
  const errors = validateSegments(entry.segments)
  if (errors.length) throw new Error(`${label}：${errors[0]}`)
  if (entry.updatedAt !== undefined && !Number.isFinite(entry.updatedAt)) throw new Error(`帧表覆盖的 updatedAt 必须是有限数字：${key}`)
  return {
    segments: cloneSegments(entry.segments),
    ...(entry.updatedAt === undefined ? {} : { updatedAt: entry.updatedAt }),
  }
}

/** 逐键检查，保留所有坏键供启动诊断；合法项仍返回深拷贝。 */
export function inspectOverrideMap(value) {
  if (value == null) return { overrides: {}, issues: [] }
  if (!isRecord(value)) return { overrides: {}, issues: [{ key: null, message: 'skillSegmentOverrides 必须是对象', repairable: false }] }
  const overrides = {}
  const issues = []
  for (const key of Object.keys(value)) {
    try {
      if (dangerousKeys.includes(key)) throw new Error(`技能帧表覆盖含不支持的字段：${key}`)
      if (!splitOverrideKey(key)) throw new Error(`技能帧表覆盖键必须是 chr|code：${key}`)
      overrides[key] = normalizeEntry(key, value[key])
    } catch (cause) {
      issues.push({ key, message: cause.message, repairable: true })
    }
  }
  if (bytesOf(JSON.stringify(overrides)) > maxOverrideBytes) {
    issues.push({ key: null, message: '技能帧表覆盖超过 2 MiB 上限', repairable: false })
  }
  return { overrides, issues }
}

/** 归一化一整份覆盖表；任一坏键都会拒绝，保持原有硬校验语义。 */
export function normalizeOverrideMap(value) {
  const result = inspectOverrideMap(value)
  if (result.issues.length) throw new Error(result.issues[0].message)
  return result.overrides
}

function diagnosticOf(result, raw) {
  const issues = result.issues.map(issue => ({ ...issue, key: issue.key ?? overrideStorageKey }))
  const first = issues[0]
  const message = issues.length === 1
    ? (first.message.startsWith('本地技能帧表存档') ? first.message : `本地技能帧表存档损坏：${first.message}`)
    : `本地技能帧表存档损坏（${issues.length} 项）：${issues.map(issue => `${issue.key}：${issue.message}`).join('；')}`
  return { storageKey: overrideStorageKey, raw, issues, message }
}

/** 诊断本机存档：不写盘、不删字段；返回合法子表与全部问题。 */
export function diagnoseOverrideArchive(raw) {
  if (raw === null || raw === '') return { overrides: {}, issues: [], raw: '' }
  let data
  try { data = JSON.parse(raw) } catch {
    const result = { overrides: {}, issues: [{ key: overrideStorageKey, message: '本地技能帧表存档损坏（不是合法 JSON），可恢复默认或重新导入', repairable: false }] }
    return { ...result, diagnostic: diagnosticOf(result, raw) }
  }
  if (!isRecord(data) || data.schema !== overrideSchema || !isRecord(data.overrides)) {
    const result = { overrides: {}, issues: [{ key: overrideStorageKey, message: '本地技能帧表存档格式不支持，可恢复默认或重新导入', repairable: false }] }
    return { ...result, diagnostic: diagnosticOf(result, raw) }
  }
  const result = inspectOverrideMap(data.overrides)
  return { ...result, raw, diagnostic: result.issues.length ? diagnosticOf(result, raw) : null }
}

export function encodeOverrideArchive(overrides) {
  const normalized = normalizeOverrideMap(overrides)
  const text = JSON.stringify({ schema: overrideSchema, overrides: normalized })
  if (bytesOf(text) > maxOverrideBytes) throw new Error('技能帧表覆盖超过 2 MiB 上限，本次保存未落盘')
  return text
}

/** 全量导出文本（自己带 schema，便于跨设备搬运）。 */
export function writeOverrideText(overrides) {
  return JSON.stringify({ schema: overrideSchema, overrides: normalizeOverrideMap(overrides) }, null, 2)
}

/** 全量导入文本：只接受本模块导出的形状；损坏文件明确报错。 */
export function readOverrideText(text) {
  const data = JSON.parse(String(text).replace(/^\uFEFF/, ''), (key, value) => {
    if (dangerousKeys.includes(key)) throw new Error('帧表存档包含不支持的字段')
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('帧表存档包含非有限数值')
    return value
  })
  if (!isRecord(data) || data.schema !== overrideSchema || !isRecord(data.overrides)) {
    throw new Error(`请选择技能帧表存档（schema ${overrideSchema}）`)
  }
  return normalizeOverrideMap(data.overrides)
}
