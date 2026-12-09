// 技能帧表覆盖的 Vue 胶水层：把 localStorage 仓库包成 `shallowRef`，供 App / 行检查器共用。
// 约定：所有写操作返回 `''`（成功）或错误文案（失败）；失败只影响帧表，不影响普通配装。
import { shallowRef } from 'vue'
import { createSkillSegmentOverrideStore, overrideKeyOf } from './skillSegmentOverrides.js'

export function useSkillSegmentOverrides(getStorage) {
  const store = createSkillSegmentOverrideStore(getStorage)
  const overrides = shallowRef({})
  const error = shallowRef('')

  try {
    overrides.value = store.load()
  } catch (cause) {
    // 存档损坏/不可用：保留空覆盖继续用，错误文案交给界面显示（不静默）。
    error.value = cause.message
  }

  function fail(cause) {
    error.value = cause.message
    return cause.message
  }

  function remember(next) {
    overrides.value = next
    error.value = ''
  }

  function save(chr, code, segments) {
    try {
      remember(store.save(chr, code, segments))
      return ''
    } catch (cause) {
      return fail(cause)
    }
  }

  function remove(chr, code) {
    try {
      remember(store.remove(chr, code))
      return ''
    } catch (cause) {
      return fail(cause)
    }
  }

  function importAll(text) {
    try {
      const result = store.importAll(text)
      remember(result.overrides)
      return result
    } catch (cause) {
      return { error: fail(cause), count: 0, replaced: 0 }
    }
  }

  function exportAll() {
    try {
      return store.exportAll()
    } catch (cause) {
      fail(cause)
      return ''
    }
  }

  function getAll() {
    return overrides.value
  }

  function overrideFor(chr, code) {
    try {
      return overrides.value[overrideKeyOf(chr, code)] ?? null
    } catch {
      return null
    }
  }

  return { overrides, error, save, remove, importAll, exportAll, getAll, overrideFor }
}