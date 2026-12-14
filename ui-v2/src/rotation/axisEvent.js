export const EVENT_TYPES = Object.freeze({
  damaged: '受击',
  revive: '恢复意识',
  fieldEnter: '登场',
  modeSwitch: '切换模态',
  lockOn: '锁定目标',
  // parallel/switchtarget：第六类 —— 切当前目标（多怪队列里换一只）；target 必填
  switchTarget: '切换目标',
  // ★ parallel/down（C682）：第七类轴行事件 —— 主体 = 倒下的那位角色（如清宵失去意识 ⇒ 凝识停止获取并清空已有层）。
  //   引擎侧同一个 `Mech.eventStep` 派发器，Vue 侧只多一个可选项（行字段仍是 {t, chr, event, mode?, target?, hpAfter?, note?}）。
  down: '失去意识',
})

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const isEventType = value => typeof value === 'string' && Object.hasOwn(EVENT_TYPES, value)

export function isValidEventRow(row) {
  try { normalizeEventRow(row); return true } catch { return false }
}

export function normalizeEventRow(row) {
  if (!isRecord(row)) throw new TypeError('事件行必须是对象')
  if (!Number.isFinite(row.t) || row.t < 0) throw new RangeError('事件时间须为非负有限数字')
  if (typeof row.chr !== 'string' || !row.chr.trim()) throw new TypeError('事件行需要角色')
  if (!isEventType(row.event)) throw new RangeError(`未知事件类型 ${String(row.event)}`)
  // parallel/switchtarget：switchTarget 的唯一载荷就是「切到哪一只」——缺了引擎按「当前目标」判 same，什么都不切
  if (row.event === 'switchTarget' && (row.target === undefined || row.target === null || !String(row.target).trim())) {
    throw new TypeError('切换目标事件需要目标（切到哪一只）')
  }
  if (Object.hasOwn(row, 'skill')) throw new TypeError('事件行不能包含技能')
  const normalized = { t: row.t, chr: row.chr, event: row.event }
  for (const field of ['mode', 'target', 'note']) {
    if (row[field] === undefined || row[field] === null || row[field] === '') continue
    if (typeof row[field] !== 'string') throw new TypeError(`事件 ${field} 必须是文本`)
    normalized[field] = row[field]
  }
  if (row.hpAfter !== undefined && row.hpAfter !== null && row.hpAfter !== '') {
    if (!Number.isFinite(row.hpAfter) || row.hpAfter < 0) throw new RangeError('受击后血量须为非负有限数字')
    normalized.hpAfter = row.hpAfter
  }
  return normalized
}

export function eventLabel(row) {
  return EVENT_TYPES[row?.event] ?? row?.event ?? ''
}

export function eventSummary(row) {
  if (!row?.event) return ''
  const parts = []
  if (row.mode) parts.push(`模态 ${row.mode}`)
  if (row.target) parts.push(`目标 ${row.target}`)
  if (row.hpAfter !== undefined) parts.push(`受击后血量 ${row.hpAfter}`)
  if (row.note) parts.push(row.note)
  return parts.join(' · ')
}
