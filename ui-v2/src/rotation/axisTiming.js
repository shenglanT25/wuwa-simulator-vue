import { collectDamagePoints, damageDuration, sumDamage, untimedDamage } from './damageWindow.js'
import { copyRowsInTimeRange, sortRowsByTime } from './rotationSegments.js'

// 时间轴三窗口：
//   · 实战窗口 [practicalStart, practicalEnd) —— 默认从启动段起点起算 120 秒；
//   · 循环窗口 [loop.start, loop.end) —— 一轮完整循环，不受实战倒计时截断；
//   · 理想轴 [0, duration] —— 整条轴不截断。
// 三个窗口是**统计视图**：启动段与循环段都会和实战窗口重叠，禁止把它们再加一遍。
// 切分一律用半开区间（起含止不含），所以 practical + overtime 正好等于整轴伤害。

const DEFAULT_PRACTICAL_DURATION = 120
const DEFAULT_COPIES = 2
const DEFAULT_GAP = 0.2

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : null
}

const nonNegative = value => {
  const number = finiteNumber(value)
  return number === null ? null : Math.max(0, number)
}

function timingSource(input) {
  if (!input || typeof input !== 'object') return {}
  for (const key of ['axisTiming', 'timing', 'axisTimer']) {
    const value = input[key]
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  }
  return input
}

function normalizeMode(value) {
  const text = String(value ?? '').trim().toLocaleLowerCase('zh-CN')
  return ['countup', '正计时', 'up', 'elapsed'].includes(text) ? 'countup' : 'countdown'
}

// 接受 {start,end} / {from,to} / [start,end] 三种写法，也接受扁平键。
// 启动段允许零长度（只用来钉住实战窗口/倒计时的起点）；循环段必须是正长度。
function readRange(source, nestedKeys, startKeys, endKeys, allowEmpty = false) {
  let start = null
  let end = null
  for (const key of nestedKeys) {
    const value = source[key]
    if (Array.isArray(value)) [start, end] = value
    else if (value && typeof value === 'object') {
      start = value.start ?? value.from
      end = value.end ?? value.to
    }
    if (start != null && end != null) break
  }
  for (const key of startKeys) if (start == null && source[key] != null) start = source[key]
  for (const key of endKeys) if (end == null && source[key] != null) end = source[key]
  const from = nonNegative(start)
  const to = nonNegative(end)
  if (from === null || to === null || to < from || (!allowEmpty && to === from)) return null
  return { start: from, end: to }
}

function readDuration(source) {
  const candidates = [source.practicalDuration, source.windowDuration, source.countdownDuration]
  if (source.practical && typeof source.practical === 'object') candidates.push(source.practical.duration)
  for (const value of candidates) {
    const number = finiteNumber(value)
    if (number !== null && number > 0) return number
  }
  return DEFAULT_PRACTICAL_DURATION
}
export function normalizeAxisTiming(input) {
  const source = timingSource(input)
  const practicalDuration = readDuration(source)
  const startup = readRange(source,
    ['startup', 'opening', '启动段'],
    ['startupStart', 'startupFrom', 'openingStart'],
    ['startupEnd', 'startupTo', 'openingEnd'], true)
  const explicitStart = nonNegative(source.practicalStart ?? source.windowStart ?? source.practical?.start)
  // 实战窗口永远从启动段起点开始；没有启动段时才读显式起点（默认 0）。
  const practicalStart = startup ? startup.start : (explicitStart ?? 0)
  const practicalEnd = practicalStart + practicalDuration
  // 启动段若越出实战窗口，夹到截止点，保证「启动段伤害 ⊆ 实战窗口伤害」。
  const clampedStartup = startup
    ? { start: startup.start, end: Math.min(startup.end, practicalEnd) }
    : null
  const loop = readRange(source,
    ['loop', 'cycle', '循环段'],
    ['loopStart', 'loopFrom'],
    ['loopEnd', 'loopTo'])
  const copiesValue = finiteNumber(source.copies ?? source.loopCopies ?? source.count)
  const copies = Number.isInteger(copiesValue) && copiesValue >= 1 && copiesValue <= 50 ? copiesValue : DEFAULT_COPIES
  const gapValue = finiteNumber(source.gap ?? source.loopGap)
  const loopSegments = Array.isArray(source.loopSegments) ? source.loopSegments.flatMap(range => {
    if (!range || typeof range !== 'object') return []
    const start = nonNegative(range.start)
    const end = nonNegative(range.end)
    return start !== null && end !== null && end > start ? [{ start, end }] : []
  }) : null
  return {
    mode: normalizeMode(source.mode ?? source.direction ?? source.timerMode),
    practicalStart,
    practicalDuration,
    practicalEnd,
    startup: clampedStartup,
    startupStart: clampedStartup?.start ?? null,
    startupEnd: clampedStartup?.end ?? null,
    loop,
    loopStart: loop?.start ?? null,
    loopEnd: loop?.end ?? null,
    loopDuration: loop ? loop.end - loop.start : null,
    copies,
    gap: gapValue !== null && gapValue >= 0 ? gapValue : DEFAULT_GAP,
    ...(loopSegments === null ? {} : { loopSegments }),
  }
}

// 正计时显示实际时间；倒计时从启动段起点按 practicalDuration 往下走，
// 过了截止点继续变负（超时区），不做夹取。
export function timerDisplay(actualT, timing) {
  const time = finiteNumber(actualT)
  if (time === null) return null
  const plan = normalizeAxisTiming(timing)
  return plan.mode === 'countup' ? time : plan.practicalDuration - (time - plan.practicalStart)
}

// 倒计时显示值转内部实际时间，结果不低于 0。
export function timerToActual(displayT, timing) {
  const display = finiteNumber(displayT)
  if (display === null) return null
  const plan = normalizeAxisTiming(timing)
  if (plan.mode === 'countup') return Math.max(0, display)
  return Math.max(0, plan.practicalStart + (plan.practicalDuration - display))
}

// 先按十分位取整，再拆分/进位，避免 59.96 被直接截成 0:59.9 或负号落到秒数前。
function roundedTenths(value) {
  const scaled = Math.abs(value) * 10
  return Math.sign(value) * Math.round(scaled + Number.EPSILON * Math.max(1, scaled) * 4)
}

// 把 timerDisplay 的数值结果格式化为轴行文本；mode 可传模式字符串或 timing 对象。
// 正计时固定一位小数并带 s；倒计时使用 n:m.k，允许整体负号表示超时。
export function formatTimerDisplay(displayT, mode = 'countdown') {
  const display = finiteNumber(displayT)
  if (display === null) return null
  const direction = typeof mode === 'string' ? mode : (mode?.mode ?? mode?.direction ?? mode?.timerMode)
  if (normalizeMode(direction) === 'countup') {
    const tenths = roundedTenths(Math.max(0, display))
    return `${(tenths / 10).toFixed(1)}s`
  }
  const tenths = roundedTenths(display)
  const sign = tenths < 0 ? '-' : ''
  const absolute = Math.abs(tenths)
  const minutes = Math.floor(absolute / 600)
  const seconds = Math.floor((absolute % 600) / 10)
  const decimal = absolute % 10
  return `${sign}${minutes}:${String(seconds).padStart(2, '0')}.${decimal}`
}

// 文本输入只负责解析，不在这里夹取实际时间：负分秒要留给 timerToActual 转成超时区。
// 接受秒、带 s/秒 的秒，以及整体带符号的 m:ss.k；拒绝内部负号与非法冒号形态。
export function parseTimerInput(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string') return null
  const text = value.trim().replaceAll('：', ':')
  if (!text) return null
  const match = /^([+-]?)(?:(\d+)\s*:\s*)?(\d+(?:\.\d+)?|\.\d+)\s*(?:s|秒)?$/i.exec(text)
  if (!match) return null
  const [, sign, minutes, seconds] = match
  const secondValue = Number(seconds)
  if (!Number.isFinite(secondValue) || (minutes !== undefined && secondValue >= 60)) return null
  const magnitude = Number(minutes ?? 0) * 60 + secondValue
  const parsed = sign === '-' ? -magnitude : magnitude
  return Number.isFinite(parsed) ? parsed : null
}

export function selectTimingSummary(result, input) {
  const timing = normalizeAxisTiming(input)
  const { points } = collectDamagePoints(result)
  const engineTotal = finiteNumber(result?.total)
  let practicalDamage = sumDamage(points, -Infinity, timing.practicalEnd) + untimedDamage(points)
  let overtimeDamage = sumDamage(points, timing.practicalEnd, Infinity)
  let totalDamage
  if (!points.length && engineTotal !== null) {
    // 没有逐条时间账（合成结果）时，把引擎总伤整体视为实战窗口伤害。
    practicalDamage = engineTotal
    overtimeDamage = 0
    totalDamage = engineTotal
  } else {
    totalDamage = practicalDamage + overtimeDamage
    if (engineTotal !== null) {
      // 两本账的浮点尾数或未落时间戳的账并入超时区，保持 total = practical + overtime。
      const residual = engineTotal - totalDamage
      if (Math.abs(residual) > 1e-9) {
        overtimeDamage += residual
        totalDamage = practicalDamage + overtimeDamage
      }
    }
  }
  const startupDamage = timing.startup ? sumDamage(points, timing.startup.start, timing.startup.end) : 0
  const loopDamage = timing.loop ? sumDamage(points, timing.loop.start, timing.loop.end) : 0
  const loopDuration = timing.loop ? timing.loop.end - timing.loop.start : null
  const duration = damageDuration(result, input, points)
  return {
    startupDamage,
    practicalDamage,
    overtimeDamage,
    totalDamage,
    outputDamage: totalDamage - startupDamage,
    loopDamage,
    practicalDps: timing.practicalDuration > 0 ? practicalDamage / timing.practicalDuration : null,
    loopDps: loopDuration > 0 ? loopDamage / loopDuration : null,
    idealDps: duration > 0 ? totalDamage / duration : null,
    practicalStart: timing.practicalStart,
    practicalEnd: timing.practicalEnd,
    practicalDuration: timing.practicalDuration,
    loopStart: timing.loop?.start ?? null,
    loopEnd: timing.loop?.end ?? null,
    loopDuration,
    startupStart: timing.startup?.start ?? null,
    startupEnd: timing.startup?.end ?? null,
    duration,
    loopFallback: timing.loop === null,
    engineTotal,
    residualDamage: engineTotal === null ? 0 : totalDamage - engineTotal,
  }
}

// 循环复制预览：与 copyLoopSegment 使用同一区间、锚点和份数口径，供 UI 在提交前展示。
export function previewLoopCopy(rows, timing, copies, gap) {
  const list = Array.isArray(rows) ? rows : []
  const source = timingSource(timing)
  const plan = normalizeAxisTiming(source)
  const countInput = copies === undefined ? (source.copies ?? source.loopCopies ?? source.count) : copies
  const gapInput = gap === undefined ? (source.gap ?? source.loopGap) : gap
  const count = countInput === undefined ? plan.copies : Number(countInput)
  const gapValue = gapInput === undefined ? plan.gap : Number(gapInput)
  const times = list.map(row => finiteNumber(row?.t)).filter(time => time !== null)
  const axisEnd = times.length ? Math.max(...times) : 0
  const segment = plan.loop ? list.filter(row => {
    const time = finiteNumber(row?.t)
    return time !== null && time >= plan.loop.start && time < plan.loop.end
  }) : []
  const offsets = segment.map(row => finiteNumber(row.t) - plan.loop.start)
  const minOffset = offsets.length ? Math.min(...offsets) : 0
  const maxOffset = offsets.length ? Math.max(...offsets) : 0
  const addedCopies = Number.isInteger(count) ? Math.max(0, Math.min(50, count) - 1) : 0
  const anchor = plan.loop ? Math.max(axisEnd, plan.loop.end) + gapValue : axisEnd
  const duration = plan.loop ? plan.loop.end - plan.loop.start : 0
  const appendStart = segment.length && addedCopies ? anchor + minOffset : null
  const appendEnd = segment.length && addedCopies ? anchor + (addedCopies - 1) * (duration + gapValue) + maxOffset : null
  return {
    valid: Boolean(plan.loop && segment.length && Number.isInteger(count) && count >= 2 && count <= 50 && Number.isFinite(gapValue) && gapValue >= 0),
    loopStart: plan.loop?.start ?? null,
    loopEnd: plan.loop?.end ?? null,
    loopRowCount: segment.length,
    copies: Number.isInteger(count) ? count : plan.copies,
    addedCopies,
    addedRows: segment.length * addedCopies,
    anchor,
    appendStart,
    appendEnd,
    afterEnd: appendEnd === null ? axisEnd : Math.max(axisEnd, appendEnd),
  }
}

// 把 [loop.start, loop.end) 的单轮循环复制到当前轴末。副本保持段内相对间隔与行字段，
// 技能 / 事件 / 标记一视同仁；`copies` 是总份数（含原段），与 copySegmentRows 口径一致。
// 没有循环段时安全回落为「按时间排序、不追加」。
export function copyLoopSegment(rows, timing, copies, gap) {
  const list = Array.isArray(rows) ? rows : []
  const plan = normalizeAxisTiming(timing)
  if (!plan.loop) return sortRowsByTime(list)
  const count = copies === undefined ? plan.copies : Number(copies)
  const gapValue = gap === undefined ? plan.gap : Number(gap)
  if (!Number.isInteger(count) || count < 1 || count > 50) throw new RangeError('复制份数须为 1–50 的整数')
  if (!Number.isFinite(gapValue) || gapValue < 0) throw new RangeError('循环间隔须为非负数字')
  if (count < 2) return sortRowsByTime(list)
  let axisEnd = -Infinity
  for (const row of list) {
    const time = finiteNumber(row?.t)
    if (time !== null) axisEnd = Math.max(axisEnd, time)
  }
  const anchor = (axisEnd === -Infinity ? plan.loop.end : Math.max(axisEnd, plan.loop.end)) + gapValue
  return copyRowsInTimeRange(list, plan.loop.start, plan.loop.end, count, gapValue, anchor)
}