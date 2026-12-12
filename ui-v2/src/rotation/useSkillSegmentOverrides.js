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

  // validate(overrides) 由 App 注入：返回 '' 表示引擎接受，返回文案表示拒绝。
  // 引擎先验、localStorage 后写；写入失败再把引擎回滚到导入前，避免两份状态分叉。
  function importAll(text, validate) {
    try {
      const result = store.prepareImport(text)
      if (validate) {
        const previous = overrides.value
        const rejection = validate(result.overrides)
        if (rejection) {
          error.value = String(rejection)
          return { error: error.value, count: 0, replaced: 0 }
        }
        try { store.commitImport(result.overrides) }
        catch (cause) { validate(previous); throw cause }
      } else store.commitImport(result.overrides)
      remember(result.overrides)
      return result
    } catch (cause) {
      return { error: fail(cause), count: 0, replaced: 0 }
    }
  }

  function clear(validate) {
    try {
      const previous = overrides.value
      if (validate) {
        const rejection = validate({})
        if (rejection) {
          error.value = String(rejection)
          return error.value
        }
        try { store.clear() }
        catch (cause) { validate(previous); throw cause }
      } else store.clear()
      remember({})
      return ''
    } catch (cause) {
      return fail(cause)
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

  return { overrides, error, save, remove, clear, importAll, exportAll, getAll, overrideFor }
}