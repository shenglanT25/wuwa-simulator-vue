import { getPresetInput, normalizeResourceStateOverridesInput } from '../engine/bridge.js'
import { normalizeEventRow } from './axisEvent.js'
import { normalizeSegmentRowFields } from './skillSegmentPlan.js'
import { normalizeOverrideMap } from './skillSegmentOverrides.js'

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const slots = ['main', 'sub1', 'sub2']

export function importAxisCard(text, catalog) {
  const card = JSON.parse(text.replace(/^\uFEFF/, ''), (key, value) => {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('轴卡包含不支持的字段')
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('轴卡包含非有限数值')
    return value
  })
  if (!isRecord(card) || card.schema !== 'ww-baseline/1') throw new Error('请选择 ww-baseline/1 格式的轴卡')
  if (typeof card.plan === 'string') return getPresetInput(card.plan)
  if (!Array.isArray(card.rows) || !card.rows.length || !Array.isArray(card.panels)) {
    throw new Error('角色轴卡需包含 rows 和 panels')
  }
  const keys = new Map(catalog.characters.flatMap(({ key, name }) => [[key, key], [name, key]]))
  function resolveKey(chr) {
    if (!keys.has(chr)) throw new Error(`未知角色 ${chr}`)
    return keys.get(chr)
  }
  const main = resolveKey(card.key)
  if (!Number.isInteger(card.chain) || card.chain < 0 || card.chain > 6) throw new Error('角色轴卡的共鸣链需为 0–6')
  const rows = card.rows.map((row, index) => {
    if (!isRecord(row) || !Number.isFinite(row.t) || typeof row.chr !== 'string' || !row.chr) {
      throw new Error(`第 ${index + 1} 步缺少有效时刻或角色`)
    }
    resolveKey(row.chr)
    if (Object.hasOwn(row, 'event')) {
      try { return normalizeEventRow(row) } catch (cause) {
        throw new Error(`第 ${index + 1} 步事件无效：${cause.message}`)
      }
    }
    if (typeof row.skill !== 'string' || !row.skill) throw new Error(`第 ${index + 1} 步缺少有效技能键`)
    // 存量轴卡回放沿用 fullRow 的默认值，保留条件、资源与其他行字段。
    return normalizeSegmentRowFields({ ...row, mult: null, times: 1, res: row.res || 0, note: row.note || '' })
  })
  const cardPanels = {}
  for (const panel of card.panels) {
    if (!isRecord(panel)) throw new Error('轴卡面板格式错误')
    const live = panel.specFrom === 'echoConfig'
    if (panel.specFrom !== undefined && !live) throw new Error('未知轴卡面板来源')
    const spec = panel.spec
    const key = resolveKey(live ? panel.chr ?? spec?.key ?? card.chr : spec?.key)
    if (Object.hasOwn(cardPanels, key)) throw new Error(`轴卡面板重复 ${key}`)
    if (!live && (!Array.isArray(spec.slots) || typeof spec.weaponName !== 'string')) throw new Error(`轴卡面板不完整 ${key}`)
    cardPanels[key] = live ? { live } : { spec }
  }
  if (!Object.hasOwn(cardPanels, main)) throw new Error('轴卡缺少主角面板')
  const order = [...new Set([main, ...Object.keys(cardPanels), ...rows.map(row => resolveKey(row.chr))])]
  if (!order.length) throw new Error('轴卡缺少参演角色')
  // 常规轴卡仍是三人队伍；机制窗口卡可有第四名诊断参演角色。
  // 队伍槽只决定界面编队，卡面面板与轴行保留全部角色，计算按原卡回放。
  const team = Object.fromEntries(slots.map((slot, index) => [slot, order[index] ?? null]))
  // 技能帧表覆盖（parallel/skill-segments-frame-editor）：卡里带着就一起回放，没带就保留本机这份。
  const segmentOverrides = card.skillSegmentOverrides === undefined ? null : normalizeOverrideMap(card.skillSegmentOverrides)
  const input = {
    version: 1, team, rows, cardPanels, cardChain: { key: main, value: card.chain },
    ...(card.axisIn !== undefined ? { axisInputs: card.axisIn } : {}),
    ...(card.mateChains !== undefined ? { mateChains: card.mateChains } : {}),
    ...(segmentOverrides && Object.keys(segmentOverrides).length ? { skillSegmentOverrides: segmentOverrides } : {}),
    // 多怪卡（J-8/J-71）：队列与溢出模式随卡回放，缺省 = 单怪默认态。
    ...(Array.isArray(card.monsters) && card.monsters.length ? { monsters: card.monsters, monMode: card.monMode === 1 ? 1 : 0 } : {}),
  }
  return normalizeResourceStateOverridesInput(input)
}
