import createLegacy from '#legacyFactory'
import { validateResourceRules } from '../rotation/resourceRules.js'

const version = 1
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const copyJson = value => JSON.parse(JSON.stringify(value))

export function getCatalog() {
  return copyJson(createLegacy().catalog())
}

export function getZoneCatalog() {
  return copyJson(createLegacy().zones())
}

export function getPresetInput(id) {
  return copyJson(createLegacy().preset(id))
}

export function getTeamView(input) {
  return copyJson(createLegacy().teamView(copyJson(input)))
}

export function getTeamAxis(input) {
  return copyJson(createLegacy().teamAxis(copyJson(input)))
}

export function getRowSettings(input, index, result) {
  return copyJson(createLegacy().rowSettings(copyJson(input), index, result))
}

export function parseRowOverrides(input, index, draft) {
  return createLegacy().parseRowOverrides(copyJson(input), index, copyJson(draft))
}

export function simulateAxis(input) {
  // JSON 往返隔离调用方对象，兼容 Vue 响应式对象。禁止非有限数字静默变成默认值。
  const validateValue = (key, value) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new TypeError(`不支持的输入字段：${key}`)
    if (typeof value === 'number' && !Number.isFinite(value)) throw new TypeError('输入数值必须为有限数字')
    return value
  }
  const json = typeof input === 'string' ? input : JSON.stringify(input, validateValue)
  const request = JSON.parse(json, validateValue)
  if (!isRecord(request) || request.version !== version || !Array.isArray(request.rows)) {
    throw new TypeError('计算输入需要 version: 1 和 rows 数组')
  }
  if (request.presetId !== undefined && typeof request.presetId !== 'string') {
    throw new TypeError('presetId 必须为字符串')
  }
  if (request.critMode !== undefined && !['expect', 'crit'].includes(request.critMode)) {
    throw new RangeError('critMode 须为 expect 或 crit')
  }
  for (const key of ['team', 'loadout', 'target', 'axisInputs', 'conditions']) {
    if (request[key] !== undefined && !isRecord(request[key])) throw new TypeError(`${key} 必须为对象`)
  }
  for (const [index, row] of request.rows.entries()) {
    if (!isRecord(row) || typeof row.chr !== 'string' || typeof row.skill !== 'string') {
      throw new TypeError(`第 ${index + 1} 步需要角色与技能键`)
    }
  }
  validateResourceRules(request.resourceRules)
  const result = createLegacy().calculate(request)
  if (![result.total, result.direct, result.effect, ...result.hits.map(hit => hit.dmg)].every(Number.isFinite)) {
    throw new Error('原版计算返回了非有限伤害')
  }
  const rows = request.rows.map(({ t, chr, skill }, rowIndex) => ({
    rowIndex, t, chr, skill, direct: 0, hitIndexes: [],
  }))
  // 保留原版归属。没有轴行下标的派生命中仍在 hits 和总伤中。
  for (const [index, hit] of result.hits.entries()) {
    const row = rows[hit.rowIdx]
    if (!row) continue
    row.direct += hit.dmg
    row.hitIndexes.push(index)
  }
  return copyJson({ version, ...result, rows })
}
