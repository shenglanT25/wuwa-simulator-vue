import { getTeamView } from '../engine/bridge.js'

export const TEAM_MATRIX_CHAINS = [0, 1, 2, 3, 4, 5, 6]
export const TEAM_MATRIX_WEAPONS = [1, 5]
export const TEAM_MATRIX_FIXED_WEAPONS = [0, 1, 2, 3, 4, 5]
const SLOTS = [
  { slot: 'main', label: '主C' },
  { slot: 'sub1', label: '1号副C' },
  { slot: 'sub2', label: '2号副C' },
]
const sameValues = (left, right) => left.length === right.length && left.every((value, index) => value === right[index])

function currentLoadout(input, member) {
  let current = {}
  for (const [key, value] of Object.entries(input?.loadout ?? {})) {
    if (key === member.key || key === member.name) current = value ?? {}
  }
  return current
}

function currentValue(input, member, type) {
  const loadout = currentLoadout(input, member)
  if (type === 'weapon') return loadout.weapon ?? member.weapon ?? 1
  const declared = member.slot === 'main' ? input?.cardChain?.value : input?.mateChains?.[member.key]
  return loadout.chain ?? declared ?? member.chain ?? 0
}

export function getTeamMatrixAttributes(input, getTeamViewFn = getTeamView) {
  const members = getTeamViewFn(input)
  if (!Array.isArray(members) || members.length !== 3) throw new Error('养成对比需要当前队伍恰好有 3 名成员')
  return SLOTS.flatMap(({ slot, label }) => {
    const member = members.find(item => item.slot === slot) ?? members.find(item => item.key === slot)
    if (!member) throw new Error(`当前队伍缺少 ${label}`)
    return ['chain', 'weapon'].map(type => ({
      id: `${slot}.${type}`, slot, type, memberKey: member.key, memberName: member.name,
      label: `${label} · ${member.name} · ${type === 'chain' ? '共鸣链' : '武器阶'}`,
      shortLabel: `${label}${type === 'chain' ? '链数' : '武器阶'}`,
      current: currentValue(input, member, type),
    }))
  })
}

export function getDefaultTeamMatrixConfig(input, getTeamViewFn = getTeamView) {
  const attributes = getTeamMatrixAttributes(input, getTeamViewFn)
  return { fixed: Object.fromEntries(attributes.slice(0, 4).map(attr => [attr.id, attr.current])), chainValues: {} }
}

function normalizeFixed(attributes, fixed) {
  const byId = new Map(attributes.map(attr => [attr.id, attr]))
  const result = {}
  for (const [id, raw] of Object.entries(fixed ?? {})) {
    const attr = byId.get(id)
    if (!attr) throw new Error(`未知定量属性：${id}`)
    const value = Number(raw)
    const allowed = attr.type === 'chain' ? TEAM_MATRIX_CHAINS : TEAM_MATRIX_FIXED_WEAPONS
    if (!Number.isInteger(value) || !allowed.includes(value)) throw new Error(`${attr.label} 的定量值无效`)
    result[id] = value
  }
  return result
}

function normalizeChainValues(attributes, fixed, chainValues) {
  const result = {}
  for (const attr of attributes.filter(item => item.type === 'chain' && fixed[item.id] === undefined)) {
    const raw = chainValues?.[attr.id] ?? TEAM_MATRIX_CHAINS
    if (!Array.isArray(raw) || raw.length === 0) throw new Error(`${attr.label} 至少选择一个变化链值`)
    const values = [...new Set(raw.map(Number))].sort((a, b) => a - b)
    if (values.some(value => !Number.isInteger(value) || !TEAM_MATRIX_CHAINS.includes(value))) throw new Error(`${attr.label} 的变化链值无效`)
    result[attr.id] = values
  }
  return result
}

export function getTeamMatrixPlan(input, config = {}, getTeamViewFn = getTeamView) {
  const attributes = getTeamMatrixAttributes(input, getTeamViewFn)
  const fixed = normalizeFixed(attributes, config.fixed)
  const chainValues = normalizeChainValues(attributes, fixed, config.chainValues)
  const fixedCount = Object.keys(fixed).length
  if (fixedCount < 3 || fixedCount > 6) throw new Error('定量属性数量必须为 3–6 个')
  const customChain = attributes.some(attr => attr.type === 'chain' && fixed[attr.id] === undefined && !sameValues(chainValues[attr.id], TEAM_MATRIX_CHAINS))
  if (fixedCount === 3 && !customChain) throw new Error('只选 3 个定量时，至少一个变化链数需要使用自定义链值子集')
  const variableAttributes = attributes.filter(attr => fixed[attr.id] === undefined).map(attr => ({
    ...attr,
    values: attr.type === 'chain' ? chainValues[attr.id] : TEAM_MATRIX_WEAPONS,
  }))
  const count = variableAttributes.reduce((total, attr) => total * attr.values.length, 1)
  return { attributes, fixed, chainValues, fixedCount, customChain, variableAttributes, count }
}

export const formatMatrixWeapon = value => value === 0 ? '0（引擎0阶·非完整无武器）' : `${value} 阶`
