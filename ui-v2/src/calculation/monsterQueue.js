import { highTier, numberFields } from './targetSettings.js'

// 多怪队列草稿（parallel/multitarget）。逐目标 Cost/危险等级是登记字段：
// 引擎计算读轴级输入 harmCost/targetTier（原版 v430 口径，全轴共用），这里不改口径。
export function entryDraft(monster) {
  return {
    // 只有名字、无 monId 的项（如轴卡里的 A/B）回读为自建，保住名字；两者皆无 = 默认怪。
    source: monster?.monId === null ? 'custom' : monster?.monId || (monster?.name ? 'custom' : ''),
    name: monster?.name ?? '', tier: monster?.tier ?? '',
    cost: monster?.cost ?? 4,
    ...Object.fromEntries(numberFields.map(key => [key, monster?.[key] ?? ''])),
    resist: { ...monster?.resist },
  }
}

export function selectEntry(source, catalog) {
  if (source === 'custom') return entryDraft({ monId: null })
  return entryDraft(catalog.monsters.find(entry => entry.monId === source))
}

export const queueDraft = input => (input?.monsters ?? []).map(entryDraft)

export function gateDraft(input, axisInputs) {
  return { cost: axisInputs?.harmCost ?? 4, tier: axisInputs?.targetTier ?? 1, mode: input?.monMode === 1 ? 1 : 0 }
}

// 与单目标 targetPatch 同一套字段归一；队列项不携带轴级输入。
export function entryPatch(draft) {
  if (draft.source === 'custom' && !draft.name.trim()) throw new Error('自建目标需要名称（转火与锁定按名称识别）')
  const monster = { hp: draft.hp === '' ? null : Number(draft.hp) }
  if (draft.source) {
    monster.monId = draft.source === 'custom' ? null : draft.source
    if (draft.name.trim()) monster.name = draft.name.trim()
    monster.cost = Number(draft.cost)
  }
  if (draft.tier) monster.tier = draft.tier
  for (const key of numberFields.filter(key => key !== 'hp')) {
    if (draft[key] !== '') monster[key] = Number(draft[key])
  }
  const resist = Object.fromEntries(Object.entries(draft.resist).filter(([, value]) => value != null && value !== '')
    .map(([key, value]) => [key, Number(value)]))
  if (Object.keys(resist).length) monster.resist = resist
  return monster
}

export function queuePatch(drafts, gate) {
  if (!drafts.length) throw new Error('多怪队列至少需要一只目标')
  return {
    monsters: drafts.map(entryPatch),
    monMode: Number(gate.mode) === 1 ? 1 : 0,
    axisInputs: { harmCost: Number(gate.cost), targetTier: Number(gate.tier) },
    target: null, replaceTarget: true,
  }
}

// 队列身份键：与引擎 monTargetKey 同口径（monId 优先、名字兜底）；默认怪用怪物表默认行。
export function entryKey(draft, catalog) {
  if (draft.source === 'custom') return draft.name.trim()
  return draft.source || String(catalog.targetDefaults.monId ?? '')
}

export function duplicateEntries(drafts, catalog) {
  const seen = new Map()
  const duplicates = []
  drafts.forEach((draft, index) => {
    const key = entryKey(draft, catalog)
    if (!key) return
    if (seen.has(key)) duplicates.push(index)
    else seen.set(key, index)
  })
  return duplicates
}

export const entryLabel = (entry, index) => entry?.name || entry?.monId || `第${index + 1}只`
export const tierGateOf = tier => highTier(tier)