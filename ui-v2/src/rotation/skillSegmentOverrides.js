// 技能帧表本地覆盖仓库：localStorage 存取、候选准备、提交与坏存档诊断。
// 数据真源仍是 data/角色-技能.js；这里只保存本机覆盖，按 chr|code 归档。
import { cloneSegments } from './skillSegmentFrames.js'
import { validateSegments } from './skillSegmentValidation.js'
import {
  diagnoseOverrideArchive, encodeOverrideArchive, normalizeOverrideMap,
  overrideKeyOf, overrideStorageKey, readOverrideText, writeOverrideText,
} from './skillSegmentOverrideCodec.js'
export * from './skillSegmentOverrideCodec.js'

/** `getStorage` 可注入；任何一步失败都抛带原因的错误，由 Vue 胶水层转成界面文案。 */
export function createSkillSegmentOverrideStore(getStorage = () => globalThis.localStorage) {
  let cache = null

  function storage() {
    let found = null
    try { found = getStorage() } catch (cause) { throw new Error(`本地存储不可用（${cause?.name ?? '未知错误'}），技能帧表不会保存`) }
    if (!found) throw new Error('本地存储不可用，技能帧表不会保存')
    return found
  }

  function write(overrides) {
    const text = encodeOverrideArchive(overrides)
    const target = storage()
    try { target.setItem(overrideStorageKey, text) } catch (cause) {
      throw new Error(`本地技能帧表写入失败（${cause?.name ?? '未知错误'}）`)
    }
  }

  // 启动诊断不删字段：合法子表继续可用，坏键与原文交给界面；load() 仍按旧契约抛错。
  function inspect() {
    const target = storage()
    let raw
    try { raw = target.getItem(overrideStorageKey) } catch (cause) {
      throw new Error(`本地技能帧表读取失败（${cause?.name ?? '未知错误'}）`)
    }
    const result = diagnoseOverrideArchive(raw)
    cache = result.overrides
    return { overrides: cache, diagnostic: result.diagnostic }
  }

  function load() {
    const result = inspect()
    if (result.diagnostic) {
      const cause = new Error(result.diagnostic.message)
      cause.diagnostic = result.diagnostic
      throw cause
    }
    return result.overrides
  }

  function getAll() {
    return cache ?? load()
  }

  // 写入口从当前已读到的存档出发；损坏时保留合法子表，不再用空表覆盖掉好键。
  function writableBase() {
    if (cache !== null) return cache
    try { return load() } catch { return cache ?? {} }
  }

  function prepareSave(chr, code, segments) {
    const key = overrideKeyOf(chr, code)
    const errors = validateSegments(segments)
    if (errors.length) throw new Error(`帧表覆盖无效（${key}）：${errors[0]}`)
    const next = { ...writableBase(), [key]: { segments: cloneSegments(segments), updatedAt: Date.now() } }
    return { key, overrides: normalizeOverrideMap(next) }
  }

  function commit(overrides) {
    const normalized = normalizeOverrideMap(overrides)
    write(normalized)
    cache = normalized
    return cache
  }

  function save(chr, code, segments) {
    const result = prepareSave(chr, code, segments)
    return commit(result.overrides)
  }

  function remove(chr, code) {
    const key = overrideKeyOf(chr, code)
    const next = { ...writableBase() }
    delete next[key]
    return commit(next)
  }

  function clear() {
    return commit({})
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

  // 修复 = 移除全部已诊断坏键，保留合法子表；只有调用方显式提交才会写盘。
  function prepareRepair() {
    return { overrides: normalizeOverrideMap(writableBase()) }
  }

  return {
    inspect, load, getAll, save, remove, clear, exportAll,
    prepareSave, prepareImport, prepareRepair, commit,
    commitImport: commit, importAll(text) {
      const result = prepareImport(text)
      commit(result.overrides)
      return result
    },
  }
}
