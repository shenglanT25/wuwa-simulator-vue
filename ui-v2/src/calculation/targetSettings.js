export const numberFields = ['level', 'hp', 'defense', 'defenseUp', 'dmgReduction']
export const targetAxisKeys = ['harmCost', 'targetTier']
// 单目标与多怪队列共用的数值字段规格（hp 单独渲染：留空 = 不限制）。
export const targetFieldSpecs = [
  { key: 'level', label: '等级', min: 1, max: 200, step: 1 },
  { key: 'defense', label: '基础防御（Lv100）', min: 1, step: 'any' },
  { key: 'defenseUp', label: '防御提升（%）', min: -100, max: 500, step: 'any' },
  { key: 'dmgReduction', label: '免伤（%）', min: 0, max: 100, step: 'any' },
]

export function targetDraft(target, axisInputs, catalog) {
  const defaults = Object.fromEntries(catalog.axisInputs.map(field => [field.key, field.def]))
  return {
    source: target?.monId === null ? 'custom' : target?.monId ?? '',
    name: target?.name ?? '', tier: target?.tier ?? '',
    cost: axisInputs?.harmCost ?? defaults.harmCost,
    tierGate: axisInputs?.targetTier ?? defaults.targetTier,
    ...Object.fromEntries(numberFields.map(key => [key, target?.[key] ?? ''])),
    resist: { ...target?.resist },
  }
}

export function selectTarget(source, catalog) {
  if (source === '') return targetDraft(undefined, undefined, catalog)
  if (source === 'custom') return targetDraft({ monId: null }, undefined, catalog)
  const monster = catalog.monsters.find(entry => entry.monId === source)
  if (!monster) return targetDraft(undefined, undefined, catalog)
  return targetDraft(monster, {
    harmCost: monster.cost,
    targetTier: monster.tier ? highTier(monster.tier) : undefined,
  }, catalog)
}

export const highTier = tier => Number(tier === '怒涛级' || tier === '海啸级')

export function targetPatch(draft) {
  const target = { hp: draft.hp === '' ? null : Number(draft.hp) }
  if (draft.source) {
    target.monId = draft.source === 'custom' ? null : draft.source
    if (draft.name.trim()) target.name = draft.name.trim()
    target.cost = Number(draft.cost)
  }
  if (draft.tier) target.tier = draft.tier
  for (const key of numberFields.filter(key => key !== 'hp')) {
    if (draft[key] !== '') target[key] = Number(draft[key])
  }
  const resist = Object.fromEntries(Object.entries(draft.resist).filter(([, value]) => value != null && value !== '')
    .map(([key, value]) => [key, Number(value)]))
  if (Object.keys(resist).length) target.resist = resist
  return {
    target,
    axisInputs: { harmCost: Number(draft.cost), targetTier: Number(draft.tierGate) },
    replaceTarget: true,
  }
}
