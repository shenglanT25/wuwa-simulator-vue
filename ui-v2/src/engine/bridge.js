import createLegacy from '#legacyFactory'
import { validateResourceRules } from '../rotation/resourceRules.js'
import { normalizeEventRow } from '../rotation/axisEvent.js'
import { normalizeOverrideMap } from '../rotation/skillSegmentOverrides.js'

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

// 仅在请求体检时读取全轴。共用一份隔离工厂与输入副本，逐行仍走行检查器的生产判据。
export function getAxisInspection(input, result) {
  const factory = createLegacy(), request = copyJson(input)
  return request.rows.map((row, index) => {
    if (row.event || row.skill === '进战') return { row }
    try { return { row, settings: factory.rowSettings(request, index, result) } }
    catch (error) { return { row, error: error.message } }
  })
}

export function parseRowOverrides(input, index, draft) {
  return createLegacy().parseRowOverrides(copyJson(input), index, copyJson(draft))
}

let resourceStateOverrideValidator = null
export function normalizeResourceStateOverridesInput(input) {
  resourceStateOverrideValidator ??= createLegacy()
  return copyJson(resourceStateOverrideValidator.normalizeResourceStateOverrides(copyJson(input)))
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
  // 多怪队列（parallel/multitarget）：每项与 target 同形；monMode 0 = 余量转移 / 1 = 全额转移。
  if (request.monsters !== undefined && (!Array.isArray(request.monsters) || request.monsters.some(entry => !isRecord(entry)))) {
    throw new TypeError('monsters 必须为对象数组')
  }
  if (request.monMode !== undefined && ![0, 1].includes(request.monMode)) throw new RangeError('monMode 须为 0 或 1')
  for (const [index, row] of request.rows.entries()) {
    if (!isRecord(row) || typeof row.chr !== 'string') {
      throw new TypeError(`第 ${index + 1} 步需要角色键`)
    }
    if (Object.hasOwn(row, 'event')) {
      try { normalizeEventRow(row) } catch (cause) {
        throw new TypeError(`第 ${index + 1} 步事件无效：${cause.message}`)
      }
    } else if (typeof row.skill !== 'string' || !row.skill) {
      throw new TypeError(`第 ${index + 1} 步需要技能键或事件类型`)
    }
  }
  validateResourceRules(request.resourceRules)
  // 技能帧表覆盖（parallel/skill-segments-frame-editor）：必须是 `{ [chr|code]: { segments } }`，
  // 每个 segments 过同一份 UI 校验；不合格直接拒绝计算（引擎那边只做深拷贝，不再猜）。
  if (request.skillSegmentOverrides !== undefined) {
    try {
      request.skillSegmentOverrides = normalizeOverrideMap(request.skillSegmentOverrides)
    } catch (cause) {
      throw new TypeError(`skillSegmentOverrides 无效：${cause.message}`)
    }
  }
  const result = createLegacy().calculate(request)
  if (![result.total, result.direct, result.effect, ...result.hits.map(hit => hit.dmg)].every(Number.isFinite)) {
    throw new Error('原版计算返回了非有限伤害')
  }
  const rows = request.rows.map(({ t, chr, skill, event, mode, target, hpAfter, note }, rowIndex) => ({
    rowIndex, t, chr,
    ...(skill === undefined ? {} : { skill }),
    ...(event === undefined ? {} : { event }),
    ...(event === undefined ? {} : {
      ...(mode === undefined ? {} : { mode }),
      ...(target === undefined ? {} : { target }),
      ...(hpAfter === undefined ? {} : { hpAfter }),
      ...(note === undefined ? {} : { note }),
    }),
    direct: 0, hitIndexes: [],
  }))
  // 旧引擎会把无技能事件行记成 0 伤害命中；UI 契约要求事件行不产伤/命中。
  // 仅过滤这类零伤事件命中，并同步重映射派生来源下标，后续命中归属不变。
  const hits = []
  const hitPositions = new Map()
  for (const [index, hit] of result.hits.entries()) {
    if (rows[hit.rowIdx]?.event && hit.dmg === 0) continue
    hitPositions.set(index, hits.length)
    hits.push(hit)
    const row = rows[hit.rowIdx]
    if (row) {
      row.direct += hit.dmg
      row.hitIndexes.push(hits.length - 1)
    }
  }
  const autoSources = hits.length === result.hits.length
    ? result.autoSources ?? []
    : (result.autoSources ?? [])
      .map(([position, rowIndex, kind]) => [hitPositions.get(position), rowIndex, kind])
      .filter(([position]) => Number.isInteger(position))
  return copyJson({ version, ...result, hits, autoSources, rows })
}
