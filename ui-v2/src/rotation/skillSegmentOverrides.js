// 技能帧表的**本地覆盖**：localStorage 存取、结构归一化、单表/全量 JSON 编解码。
//
// 为什么要这一层：`data\角色-技能.js` 的段表是生产件（只读、随版本走），用户手工校帧不能写回去
// （会与数据更新打架、也违反「不修改生产段表」的纪律）。所以覆盖只存在本机，按 `chr|code` 归档，
// 由 `teamStore.applySkillSegmentOverrides()` 交给工厂注入到 `DATA_SKILLS_DB` 的深拷贝上。
//
// 存储键 `ww-skill-segment-overrides/1`，结构 `{ [chr|code]: { segments, updatedAt } }`。
// 损坏/不可用时**明确报错**（不静默丢数据），但调用方必须保证普通配装照常可用。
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

/**
 * 归一化一整份覆盖表：键必须 `chr|code`、值必须 `{ segments, updatedAt? }`、segments 过校验、
 * 整体不超过 2 MiB；危险键（`__proto__` 等）与非有限数一律拒绝。返回深拷贝。
 */
export function normalizeOverrideMap(value) {
  if (value == null) return {}
  if (!isRecord(value)) throw new Error('skillSegmentOverrides 必须是对象')
  for (const key of Object.keys(value)) {
    if (dangerousKeys.includes(key)) throw new Error(`技能帧表覆盖含不支持的字段：${key}`)
    if (!splitOverrideKey(key)) throw new Error(`技能帧表覆盖键必须是 chr|code：${key}`)
  }
  const overrides = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry)) throw new Error(`技能帧表覆盖项必须是对象：${key}`)
    const label = `帧表覆盖无效（${key}）`
    const errors = validateSegments(entry.segments)
    if (errors.length) throw new Error(`${label}：${errors[0]}`)
    if (entry.updatedAt !== undefined && !Number.isFinite(entry.updatedAt)) throw new Error(`帧表覆盖的 updatedAt 必须是有限数字：${key}`)
    overrides[key] = {
      segments: cloneSegments(entry.segments),
      ...(entry.updatedAt === undefined ? {} : { updatedAt: entry.updatedAt }),
    }
  }
  const text = JSON.stringify(overrides)
  if (bytesOf(text) > maxOverrideBytes) throw new Error('技能帧表覆盖超过 2 MiB 上限')
  return overrides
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

/**
 * 本地覆盖仓库。`getStorage` 可注入（测试用内存实现）；任何一步失败都抛带原因的错误，
 * 由 `useSkillSegmentOverrides` 转成界面文案 —— 普通配装不因它中断。
 */
export function createSkillSegmentOverrideStore(getStorage = () => globalThis.localStorage) {
  let cache = null

  function storage() {
    let found = null
    try { found = getStorage() } catch (cause) { throw new Error(`本地存储不可用（${cause?.name ?? '未知错误'}），技能帧表不会保存`) }
    if (!found) throw new Error('本地存储不可用，技能帧表不会保存')
    return found
  }

  function parse(raw) {
    if (raw === null || raw === '') return {}
    let data
    try { data = JSON.parse(raw) } catch { throw new Error('本地技能帧表存档损坏（不是合法 JSON），可恢复默认或重新导入') }
    if (!isRecord(data) || data.schema !== overrideSchema || !isRecord(data.overrides)) {
      throw new Error('本地技能帧表存档格式不支持，可恢复默认或重新导入')
    }
    try { return normalizeOverrideMap(data.overrides) } catch (cause) { throw new Error(`本地技能帧表存档损坏：${cause.message}`) }
  }

  function write(overrides) {
    const text = JSON.stringify({ schema: overrideSchema, overrides })
    if (bytesOf(text) > maxOverrideBytes) throw new Error('技能帧表覆盖超过 2 MiB 上限，本次保存未落盘')
    const target = storage()
    try { target.setItem(overrideStorageKey, text) } catch (cause) {
      throw new Error(`本地技能帧表写入失败（${cause?.name ?? '未知错误'}）`)
    }
  }

  function load() {
    cache = parse(storage().getItem(overrideStorageKey))
    return cache
  }

  function getAll() {
    return cache ?? load()
  }

  // 写入口从「当前已读到的存档」出发；存档损坏时从不干净的空表重建（错误已由 load/error 暴露），
  // 否则用户无法用「保存」或「导入」自救。
  function writableBase() {
    if (cache !== null) return cache
    try { return load() } catch { return {} }
  }

  function save(chr, code, segments) {
    const key = overrideKeyOf(chr, code)
    const errors = validateSegments(segments, { label: `帧表覆盖无效（${key}）` })
    if (errors.length) throw new Error(errors[0])
    const next = { ...writableBase(), [key]: { segments: cloneSegments(segments), updatedAt: Date.now() } }
    const normalized = normalizeOverrideMap(next)
    write(normalized)
    cache = normalized
    return cache
  }

  function remove(chr, code) {
    const key = overrideKeyOf(chr, code)
    const next = { ...writableBase() }
    delete next[key]
    const normalized = normalizeOverrideMap(next)
    write(normalized)
    cache = normalized
    return cache
  }

  function clear() {
    write({})
    cache = {}
    return cache
  }

  function exportAll() {
    return writeOverrideText(getAll())
  }

  /** 合并导入（同键按导入内容覆盖）：返回 `{ overrides, count, replaced }`。 */
  function prepareImport(text) {
    const incoming = readOverrideText(text)
    const current = writableBase()
    const merged = { ...current, ...incoming }
    const normalized = normalizeOverrideMap(merged)
    return { overrides: normalized, count: Object.keys(incoming).length, replaced: Object.keys(incoming).filter(key => Object.hasOwn(current, key)).length }
  }

  // 先由调用方拿 prepareImport 的候选去过引擎；通过后才落盘。写入失败时 cache 保持原样。
  function commitImport(overrides) {
    const normalized = normalizeOverrideMap(overrides)
    write(normalized)
    cache = normalized
    return cache
  }

  function importAll(text) {
    const result = prepareImport(text)
    commitImport(result.overrides)
    return result
  }

  return { load, getAll, save, remove, clear, exportAll, prepareImport, commitImport, importAll }
}