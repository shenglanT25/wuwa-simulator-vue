import { validateEchoLoadout } from './echoLoadout.js'

export const echoSubTemplateStorageKey = 'ww-echo-sub-templates/1'
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const clone = value => JSON.parse(JSON.stringify(value))

function templateName(value) {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name || name.length > 60) throw new Error('模板名需为 1–60 个字符')
  return name
}

function readTemplates(storage) {
  const raw = storage.getItem(echoSubTemplateStorageKey)
  if (raw === null) return []
  const parsed = JSON.parse(raw)
  if (!Array.isArray(parsed)) throw new Error('副词条模板存档格式错误')
  return parsed.filter(item => record(item) && typeof item.id === 'string' && typeof item.name === 'string' &&
    Array.isArray(item.slots) && item.slots.every(slot => record(slot) && Array.isArray(slot.subs)) &&
    Number.isFinite(Number(item.updatedAt)))
}

function writeTemplates(storage, templates) {
  storage.setItem(echoSubTemplateStorageKey, JSON.stringify(templates))
}

// 每次读写都经过当前存储入口：换角色不共享内存缓存，存储不可用也不影响配装。
export function createEchoSubTemplateStore(getStorage = () => globalThis.localStorage, now = () => Date.now()) {
  const id = () => globalThis.crypto?.randomUUID?.() ?? `echo-sub-${now()}-${Math.random().toString(36).slice(2)}`
  function list() {
    try {
      const storage = getStorage()
      if (!storage) throw new Error('浏览器未提供本地存储')
      return { templates: readTemplates(storage), error: '' }
    } catch (cause) {
      return { templates: [], error: `副词条模板读取失败：${cause.message}` }
    }
  }
  function mutate(action) {
    const storage = getStorage()
    if (!storage) throw new Error('浏览器未提供本地存储，模板未保存')
    const templates = readTemplates(storage)
    const result = action(templates)
    writeTemplates(storage, result)
    return result
  }
  function save(draft, name, setName = '') {
    return mutate(templates => {
      const at = now()
      const entry = {
        id: id(), name: templateName(name), setName,
        slots: draft.slots.map(slot => ({ subs: clone(slot.subs ?? []) })),
        subTier: draft.subTier, fixedAtk: draft.fixedAtk, echo4c: draft.echo4c, mode: draft.mode,
        createdAt: at, updatedAt: at,
      }
      return [...templates, entry]
    })
  }
  function rename(templateId, value) {
    return mutate(templates => {
      if (!templates.some(item => item.id === templateId)) throw new Error('模板不存在')
      return templates.map(item => item.id === templateId ? { ...item, name: templateName(value), updatedAt: now() } : item)
    })
  }
  function remove(templateId) {
    return mutate(templates => {
      if (!templates.some(item => item.id === templateId)) throw new Error('模板不存在')
      return templates.filter(item => item.id !== templateId)
    })
  }
  function apply(template, current, options) {
    if (template.slots.length !== current.slots.length || template.slots.length !== options.count) {
      throw new Error(`模板需要 ${options.count} 个声骸槽`)
    }
    const warnings = []
    const slots = current.slots.map((slot, slotIndex) => {
      const subs = []
      for (const [subIndex, sub] of (template.slots[slotIndex].subs ?? []).entries()) {
        const key = typeof sub === 'string' ? sub : sub?.k
        const tier = typeof sub === 'string' ? 0 : sub?.t
        const spec = options.subs.find(item => item.key === key)
        const known = spec && (typeof sub === 'string' || spec.tiers.some(item => item.value === tier))
        if (!known) {
          if (slot.subs?.[subIndex] === undefined) throw new Error(`槽 ${slotIndex + 1} 第 ${subIndex + 1} 条未知词条无原值可保留`)
          warnings.push(`槽 ${slotIndex + 1} 第 ${subIndex + 1} 条未知词条已保留原值`)
          subs.push(clone(slot.subs[subIndex]))
        } else subs.push(clone(sub))
      }
      if (subs.length > options.maxSubs) throw new Error(`槽 ${slotIndex + 1} 最多 ${options.maxSubs} 条副词条`)
      return { ...slot, subs }
    })
    const draft = {
      ...current, slots,
      subTier: template.subTier, fixedAtk: template.fixedAtk, echo4c: template.echo4c, mode: template.mode,
    }
    // COST、主词条、档位与模态仍走原配装校验；apply 只生成 draft，不提交。
    return { draft: validateEchoLoadout(draft, options, current), warnings }
  }
  return { list, save, rename, remove, apply }
}
