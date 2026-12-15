import { simulateAxis } from '../engine/bridge.js'
import { clonePlain } from '../utils/clonePlain.js'
import { rankingCacheKey, stableRankingString } from '../ranking/axisRanking.js'
import { damageDistribution, selectAnalysisLedger } from './analysisLedger.js'

export const DISTRIBUTION_DIMENSIONS = [
  { key: 'actor', label: '按角色' },
  { key: 'skill', label: '按技能' },
  { key: 'type', label: '按伤害类型' },
  { key: 'element', label: '按属性' },
]

export const TIMING_MODES = [
  { key: 'practical', label: '实战', hint: '实战窗口（半开区间，未记录时刻的伤害按实战口径并入）' },
  { key: 'ideal', label: '理想', hint: '理想轴（整条轴不截断；如设置了分析区间则按分析区间）' },
  { key: 'loop', label: '循环', hint: '循环段（需先在时间轴设置里配置循环段起止秒）' },
]

export const CHAIN_VALUES = [0, 1, 2, 3, 4, 5, 6]
export const CHART_COLORS = [
  'var(--chart-1, var(--accent))', 'var(--chart-2, var(--info))', 'var(--chart-3, var(--success))',
  'var(--chart-4, var(--violet))', 'var(--warning)', 'var(--danger)', 'var(--muted)', 'var(--accent-strong, var(--accent))',
]

const finite = value => Number.isFinite(value)
const widthNumber = value => value === 0 ? '0' : (Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2))))

function intersectRange(range, start, end) {
  let lo = start
  let hi = end
  if (range && finite(range.start) && finite(range.end)) {
    lo = Math.max(lo, range.start)
    hi = Math.min(hi, range.end)
  }
  return { start: lo, end: hi, empty: !(hi > lo) }
}

/** 实战 / 理想 / 循环三口径的时间范围说明（只读摘要；不改时间轴设置）。 */
export function timingScope(summary, mode, range = null) {
  const data = summary ?? {}
  if (mode === 'loop') {
    const configured = finite(data.loopStart) && finite(data.loopEnd) && data.loopEnd > data.loopStart
    if (!configured) return { key: 'loop', label: '循环段', configured: false, start: null, end: null, text: '未配置循环段', hint: '在时间轴设置里填写循环段起止秒后可用' }
    const clipped = intersectRange(range, data.loopStart, data.loopEnd)
    if (clipped.empty) return { key: 'loop', label: '循环段', configured: false, start: data.loopStart, end: data.loopEnd, text: `${widthNumber(data.loopStart)}–${widthNumber(data.loopEnd)} 秒`, hint: '循环段与所选分析区间没有交集' }
    return { key: 'loop', label: '循环段', configured: true, start: clipped.start, end: clipped.end, rawStart: data.loopStart, rawEnd: data.loopEnd,
      text: `${widthNumber(data.loopStart)}–${widthNumber(data.loopEnd)} 秒`, hint: '半开区间，起含止不含' }
  }
  if (mode === 'practical') {
    const start = finite(data.practicalStart) ? data.practicalStart : 0
    const end = finite(data.practicalEnd) ? data.practicalEnd : Infinity
    if (!(end > start)) return { key: 'practical', label: '实战窗口', configured: false, start, end, text: '实战窗口为空', hint: '检查时间轴设置中的实战窗口' }
    const clipped = intersectRange(range, start, end)
    if (clipped.empty) return { key: 'practical', label: '实战窗口', configured: false, start, end, text: `${widthNumber(start)}–${widthNumber(end)} 秒`, hint: '实战窗口与所选分析区间没有交集' }
    return { key: 'practical', label: '实战窗口', configured: true, start: clipped.start, end: clipped.end, rawStart: start, rawEnd: end,
      text: `${widthNumber(start)}–${widthNumber(end)} 秒`, hint: '半开区间，起含止不含' }
  }
  const hasRange = range && finite(range.start) && finite(range.end)
  return {
    key: 'ideal', label: '理想轴', configured: true,
    start: hasRange ? range.start : null, end: hasRange ? range.end : null,
    text: hasRange ? `${widthNumber(range.start)}–${widthNumber(range.end)} 秒` : '整轴',
    hint: hasRange ? '按当前分析区间' : '整条轴不截断',
  }
}

/** 按三口径过滤伤害记录。实战/循环沿用引擎的半开区间；传入分析区间时取交集。 */
export function filterRecordsForMode(records, summary, mode = 'ideal', range = null) {
  const scope = timingScope(summary, mode, range)
  const list = Array.isArray(records) ? records : []
  if (!scope.configured) return { scope, records: [] }
  const filtered = list.filter(item => {
    const t = item?.t
    if (!finite(t)) return (mode === 'practical' || mode === 'ideal') && !range
    if (mode === 'ideal') return !range || (t >= range.start && t <= range.end)
    const lower = finite(scope.rawStart) ? scope.rawStart : scope.start
    const upper = finite(scope.rawEnd) ? scope.rawEnd : scope.end
    if (t < lower || t >= upper) return false
    if (range && (t < range.start || t > range.end)) return false
    return true
  })
  return { scope, records: filtered }
}

/** 角色筛选：沿用分析页的 actor 键；unknown 表示没有归属的命中/效应。 */
export function filterActorRecords(records, actor = 'all') {
  const list = Array.isArray(records) ? records : []
  if (!actor || actor === 'all') return list
  if (actor === 'unknown') return list.filter(item => !item?.actor)
  return list.filter(item => item?.actor === actor)
}

/** 环形图切片：前 maxSlices 项逐项着色，剩余项合并为「其他 N 项」。 */
export function buildChartSlices(items, maxSlices = 7) {
  const positive = (Array.isArray(items) ? items : []).filter(item => (item?.ratio ?? 0) > 0 && finite(item?.damage))
  const limit = Math.max(1, Number.isInteger(maxSlices) ? maxSlices : 7)
  const top = positive.slice(0, limit).map((item, index) => ({ ...item, color: CHART_COLORS[index % CHART_COLORS.length] }))
  const rest = positive.slice(limit)
  if (!rest.length) return top
  const damage = rest.reduce((sum, item) => sum + item.damage, 0)
  const total = positive.reduce((sum, item) => sum + item.damage, 0)
  return [...top, { key: '__other', label: `其他 ${rest.length} 项`, damage, ratio: total ? damage / total : null,
    color: CHART_COLORS[limit % CHART_COLORS.length] }]
}

export function memberSlot(member, index = 0) {
  return member?.slot || ['main', 'sub1', 'sub2'][index] || 'main'
}

export function currentChainOf(input, member, index = 0) {
  if (!input || !member) return 0
  const keys = [member.key, member.name].filter(Boolean)
  for (const key of keys) {
    const value = input.loadout?.[key]?.chain
    if (Number.isInteger(value)) return value
  }
  const slot = memberSlot(member, index)
  if (slot === 'main' && Number.isInteger(input.cardChain?.value)) return input.cardChain.value
  for (const key of keys) {
    const value = input.mateChains?.[key]
    if (Number.isInteger(value)) return value
  }
  return Number.isInteger(member.chain) ? member.chain : 0
}

/** 构造只改动某个队员共鸣链的深拷贝输入（不改原始输入）。 */
export function chainVariantInput(input, member, chain, index = 0) {
  if (!input || !member) throw new Error('缺少可修改的队伍输入')
  if (!CHAIN_VALUES.includes(chain)) throw new Error('共鸣链只能是 0–6 的整数')
  const next = clonePlain(input)
  const key = member.key ?? member.name
  const name = member.name ?? key
  const slot = memberSlot(member, index)
  next.loadout = { ...(next.loadout ?? {}) }
  if (Object.hasOwn(next.loadout, name) && name !== key) delete next.loadout[name]
  next.loadout[key] = { ...(next.loadout[key] ?? {}), chain }
  if (slot === 'main') {
    next.cardChain = { ...(next.cardChain && typeof next.cardChain === 'object' ? next.cardChain : {}), key, value: chain }
  } else {
    next.mateChains = { ...(next.mateChains ?? {}), [key]: chain }
  }
  return next
}

const abortError = () => Object.assign(new Error('共鸣链计算已取消'), { name: 'AbortError' })
const defaultYield = () => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve)
  else setTimeout(resolve, 0)
})

/**
 * 按需计算选中共鸣链：每条链只模拟一次，结果与账本进缓存；
 * 切换归类/口径/角色筛选只重复使用缓存，不再重算。串行执行并在链间让出主线程。
 */
export async function computeChainCompositions(baseInput, members, options = {}) {
  const {
    memberKey, chains = [], signal, onProgress, onResult,
    simulateAxisFn = simulateAxis, cache = new Map(), cacheLimit = 24,
    yieldFrame = defaultYield, ledgerMembers = members,
  } = options
  if (signal?.aborted) throw abortError()
  const list = Array.isArray(members) ? members : []
  const memberIndex = list.findIndex(member => member.key === memberKey || member.name === memberKey)
  if (memberIndex < 0) throw new Error('找不到要变化的队伍角色')
  const member = list[memberIndex]
  const uniqueChains = [...new Set((Array.isArray(chains) ? chains : []).map(Number))]
    .filter(chain => CHAIN_VALUES.includes(chain)).sort((a, b) => a - b)
  if (!uniqueChains.length) throw new Error('请至少选择一条共鸣链')
  const results = []
  for (let index = 0; index < uniqueChains.length; index++) {
    if (signal?.aborted) throw abortError()
    const chain = uniqueChains[index]
    const input = chainVariantInput(baseInput, member, chain, memberIndex)
    const cacheKey = `${member.key ?? member.name}:${chain}:${rankingCacheKey(input)}`
    let entry = cache.get(cacheKey)
    const cached = Boolean(entry)
    if (!entry) {
      const result = simulateAxisFn(input)
      const ledger = selectAnalysisLedger({ input, result, members: ledgerMembers })
      entry = { memberKey: member.key ?? member.name, memberName: member.name ?? member.key, chain, input, result, ledger,
        records: ledger.records, inputSignature: stableRankingString(input) }
      cache.set(cacheKey, entry)
      while (cache.size > cacheLimit) cache.delete(cache.keys().next().value)
    }
    const item = { ...entry, cached }
    results.push(item)
    onResult?.(item)
    onProgress?.({ completed: index + 1, total: uniqueChains.length, current: `${member.name ?? member.key} · ${chain} 链`, chain, cached })
    if (index < uniqueChains.length - 1) {
      await yieldFrame()
      if (signal?.aborted) throw abortError()
    }
  }
  return { memberKey: member.key ?? member.name, memberName: member.name ?? member.key, chains: uniqueChains, results }
}

/** 对单条链的缓存账本按当前归类/口径/角色筛选生成构成切片（不触发模拟）。 */
export function chainCompositionView(entry, { dimension = 'actor', timing, timingMode = 'ideal', actor = 'all', range = null, maxSlices = 6 } = {}) {
  const actorRecords = filterActorRecords(entry?.records, actor)
  const { scope, records } = filterRecordsForMode(actorRecords, timing, timingMode, range)
  const distribution = damageDistribution(records, dimension)
  return { scope, records, distribution, slices: buildChartSlices(distribution.items, maxSlices) }
}
