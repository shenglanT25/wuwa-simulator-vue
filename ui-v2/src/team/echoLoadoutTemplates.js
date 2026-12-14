import { validateEchoLoadout } from './echoLoadout.js'

export const echoLoadoutTemplateStorageKey = 'ww-echo-loadout-templates/1'
const clone = value => JSON.parse(JSON.stringify(value))
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function templateName(value) {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name || name.length > 60) throw new Error('模板名需为 1–60 个字符')
  return name
}

function readTemplates(storage) {
  const raw = storage.getItem(echoLoadoutTemplateStorageKey)
  if (raw === null) return []
  const parsed = JSON.parse(raw)
  if (!Array.isArray(parsed)) throw new Error('主副词条模板存档格式错误')
  return parsed.filter(item => record(item) && typeof item.id === 'string' && typeof item.name === 'string' &&
    Array.isArray(item.slots) && item.slots.every(slot => record(slot) && Number.isFinite(Number(slot.star)) && Array.isArray(slot.subs)) &&
    Number.isFinite(Number(item.updatedAt)))
}

function writeTemplates(storage, templates) {
  storage.setItem(echoLoadoutTemplateStorageKey, JSON.stringify(templates))
}

export function extractSubsFromLoadoutTemplate(template) {
  if (!template || !Array.isArray(template.slots)) throw new Error('主副词条模板缺少声骸槽')
  return {
    slots: template.slots.map(slot => ({ subs: clone(slot.subs ?? []) })),
    subTier: template.subTier, fixedAtk: template.fixedAtk, echo4c: template.echo4c, mode: template.mode,
  }
}

// 本地主副词条模板库：只保存五槽主词条与副词条布局，不绑定角色或套装来源。
export function createEchoLoadoutTemplateStore(getStorage = () => globalThis.localStorage, now = () => Date.now()) {
  const id = () => globalThis.crypto?.randomUUID?.() ?? `echo-loadout-${now()}-${Math.random().toString(36).slice(2)}`

  function list() {
    try {
      const storage = getStorage()
      if (!storage) throw new Error('浏览器未提供本地存储')
      return { templates: readTemplates(storage), error: '' }
    } catch (cause) {
      return { templates: [], error: `主副词条模板读取失败：${cause.message}` }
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

  function save(loadout, name, setName = '') {
    if (!loadout || !Array.isArray(loadout.slots) || !loadout.slots.length) throw new Error('缺少主副词条声骸槽')
    return mutate(templates => {
      const at = now()
      const entry = {
        id: id(), name: templateName(name), setName,
        slots: loadout.slots.map(slot => ({
          star: Number(slot.star), main: String(slot.main ?? ''),
          ...(slot.mainValue !== undefined && slot.mainValue !== null ? { mainValue: slot.mainValue } : {}),
          ...(slot.echoName ? { echoName: slot.echoName } : {}),
          subs: clone(slot.subs ?? []),
        })),
        subTier: loadout.subTier, fixedAtk: loadout.fixedAtk, echo4c: loadout.echo4c,
        ...(loadout.mode !== undefined ? { mode: loadout.mode } : {}),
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
    if (!template || !Array.isArray(template.slots) || template.slots.length !== current.slots.length || template.slots.length !== options.count) {
      throw new Error(`模板需要 ${options.count} 个声骸槽`)
    }
    const draft = {
      ...current,
      slots: template.slots.map(slot => ({
        star: slot.star,
        main: slot.main,
        subs: clone(slot.subs ?? []),
      })),
      subTier: template.subTier ?? current.subTier,
      fixedAtk: template.fixedAtk ?? current.fixedAtk,
      echo4c: template.echo4c ?? current.echo4c,
      mode: template.mode ?? current.mode,
    }
    return { draft: validateEchoLoadout(draft, options, current), warnings: [] }
  }

  return { list, save, rename, remove, apply }
}
