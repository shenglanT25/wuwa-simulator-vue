// 技能帧表覆盖的 Vue 胶水层：localStorage 仓库 + 引擎先验 + 存储提交/失败回滚。
// 约定：写操作返回 ''（成功）或错误文案；损坏存档保留合法子表并给出显式诊断。
import { shallowRef } from 'vue'
import { createSkillSegmentOverrideStore, overrideKeyOf } from './skillSegmentOverrides.js'

export function useSkillSegmentOverrides(getStorage) {
  const store = createSkillSegmentOverrideStore(getStorage)
  const overrides = shallowRef({})
  const error = shallowRef('')
  const diagnostic = shallowRef(null)

  try {
    const loaded = store.inspect()
    overrides.value = loaded.overrides
    diagnostic.value = loaded.diagnostic
    if (loaded.diagnostic) error.value = loaded.diagnostic.message
  } catch (cause) {
    error.value = cause.message
    diagnostic.value = cause.diagnostic ?? null
  }

  function fail(cause) {
    error.value = cause.message
    return cause.message
  }

  function remember(next) {
    overrides.value = next
    error.value = ''
    diagnostic.value = null
  }

  // 单表保存、全量导入、修复与清空共用同一事务顺序：
  // 只读候选 → 引擎先验 → localStorage 后写 → 写失败回滚引擎。
  function transact(prepare, validate) {
    const previous = overrides.value
    const candidate = prepare()
    if (validate) {
      const rejection = validate(candidate.overrides)
      if (rejection) {
        error.value = String(rejection)
        return { error: error.value }
      }
    }
    try { store.commit(candidate.overrides) } catch (cause) {
      if (validate) validate(previous)
      throw cause
    }
    remember(candidate.overrides)
    return candidate
  }

  function save(chr, code, segments, validate) {
    try {
      const result = transact(() => store.prepareSave(chr, code, segments), validate)
      return result.error ?? ''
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

  function importAll(text, validate) {
    try {
      const result = transact(() => store.prepareImport(text), validate)
      return result.error ? { error: result.error, count: 0, replaced: 0 } : result
    } catch (cause) {
      return { error: fail(cause), count: 0, replaced: 0 }
    }
  }

  function clear(validate) {
    try {
      const result = transact(() => ({ overrides: {} }), validate)
      return result.error ?? ''
    } catch (cause) {
      return fail(cause)
    }
  }

  function repair(validate) {
    if (!diagnostic.value?.issues?.some(issue => issue.repairable)) {
      return '损坏存档无法自动修复，请清空后重新导入'
    }
    try {
      const result = transact(() => store.prepareRepair(), validate)
      return result.error ?? ''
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

  return { overrides, error, diagnostic, save, remove, clear, repair, importAll, exportAll, getAll, overrideFor }
}
