import assert from 'node:assert/strict'
import test from 'node:test'
import { collectDamagePoints, sumDamage, untimedDamage } from '../src/rotation/damageWindow.js'
import { copyRowsInTimeRange, copySegmentRows } from '../src/rotation/rotationSegments.js'
import {
  copyLoopSegment, formatTimerDisplay, normalizeAxisTiming, parseTimerInput, selectTimingSummary, timerDisplay, timerToActual,
} from '../src/rotation/axisTiming.js'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'

const close = (actual, expected, epsilon = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected}`)

// 一条覆盖三种窗口的合成轴：
//   5 秒（启动段起点之前）／12 秒（启动段）／20、30 秒（循环段）／40 秒（循环段终点，半开不含）
//   125 秒（实战窗口内、但超出「0 起算」的朴素窗口）／135 秒（超时区）
function fixture() {
  return {
    total: 850, direct: 800, effect: 50, duration: 140,
    hits: [
      { t: 5, dmg: 100, chr: 'a' },
      { t: 12, dmg: 100, chr: 'a' },
      { t: 20, dmg: 200, chr: 'b' },
      { t: 30, dmg: 100, chr: 'b' },
      { t: 40, dmg: 100, chr: 'b' },
      { t: 125, dmg: 100, chr: 'a' },
      { t: 135, dmg: 100, chr: 'a' },
    ],
    effectDetails: [{ t: 30, dmg: 50, chr: 'b' }],
  }
}

const fixtureTiming = () => ({
  axisTiming: {
    mode: 'countdown',
    startup: { start: 10, end: 15 },
    loop: { start: 20, end: 40 },
    practicalDuration: 120,
  },
})

test('归一化：实战窗口从启动段起点起算，默认 120 秒；无段时安全回落', () => {
  const timing = normalizeAxisTiming({ rows: [], axisTiming: {} })
  assert.equal(timing.mode, 'countdown')
  assert.equal(timing.practicalStart, 0)
  assert.equal(timing.practicalDuration, 120)
  assert.equal(timing.practicalEnd, 120)
  assert.equal(timing.startup, null)
  assert.equal(timing.startupStart, null)
  assert.equal(timing.loop, null)
  assert.equal(timing.loopStart, null)
  assert.equal(timing.loopDuration, null)
  assert.equal(timing.copies, 2)
  assert.equal(timing.gap, 0.2)

  const aliased = normalizeAxisTiming({ axisTiming: {
    direction: '正计时', startup: { from: 5, to: 10 }, loop: [10, 30], practicalDuration: 60, copies: 3, gap: 0.5,
  } })
  assert.equal(aliased.mode, 'countup')
  assert.deepEqual(aliased.startup, { start: 5, end: 10 })
  assert.deepEqual(aliased.loop, { start: 10, end: 30 })
  assert.equal(aliased.practicalStart, 5)
  assert.equal(aliased.practicalEnd, 65)
  assert.equal(aliased.copies, 3)
  assert.equal(aliased.gap, 0.5)

  // 启动段不得越出实战窗口；反序区间、负起点、非法份数/间隔都按安全值回落。
  const clamped = normalizeAxisTiming({ axisTiming: { startup: { start: 10, end: 200 }, practicalDuration: 60 } })
  assert.deepEqual(clamped.startup, { start: 10, end: 70 })
  assert.equal(normalizeAxisTiming({ axisTiming: { loop: { start: 30, end: 10 } } }).loop, null)
  assert.equal(normalizeAxisTiming({ axisTiming: { startup: { start: -5, end: 5 } } }).practicalStart, 0)
  assert.equal(normalizeAxisTiming({ axisTiming: { copies: 99, gap: -1 } }).copies, 2)
  assert.equal(normalizeAxisTiming({ axisTiming: { copies: 99, gap: -1 } }).gap, 0.2)
  assert.equal(normalizeAxisTiming({ axisTiming: { practicalDuration: 0 } }).practicalDuration, 120)
  // 扁平键与嵌套对象等价
  const flat = normalizeAxisTiming({ startupStart: 4, startupEnd: 8, loopStart: 8, loopEnd: 20 })
  assert.deepEqual(flat.startup, { start: 4, end: 8 })
  assert.deepEqual(flat.loop, { start: 8, end: 20 })
  // 零长度启动段仍钉住实战窗口/倒计时起点，只是启动段伤害为 0。
  const zeroStartup = normalizeAxisTiming({ startupStart: 5, startupEnd: 5 })
  assert.deepEqual(zeroStartup.startup, { start: 5, end: 5 })
  assert.equal(zeroStartup.practicalStart, 5)
  assert.equal(zeroStartup.practicalEnd, 125)
  assert.equal(selectTimingSummary(fixture(), { startupStart: 5, startupEnd: 5 }).startupDamage, 0)
})

test('倒计时从启动段起点起算，过截止点继续为负；正计时显示实际时间', () => {
  const timing = { mode: 'countdown', startup: { start: 10, end: 20 }, practicalDuration: 120 }
  assert.equal(timerDisplay(10, timing), 120)
  assert.equal(timerDisplay(0, timing), 130)
  assert.equal(timerDisplay(130, timing), 0)
  assert.equal(timerDisplay(160, timing), -30)
  assert.equal(timerToActual(0, timing), 130)
  assert.equal(timerToActual(120, timing), 10)
  assert.equal(timerToActual(130, timing), 0)
  assert.equal(timerToActual(140, timing), 0, '内部实际时间不得为负')
  assert.equal(timerToActual(5, timing), 125)
  assert.equal(timerDisplay(12.5, { mode: 'countup' }), 12.5)
  assert.equal(timerToActual(12.5, { mode: 'countup' }), 12.5)
  assert.equal(timerToActual(-3, { mode: 'countup' }), 0)
  assert.equal(timerDisplay(null, timing), null)

  // 反向自证：忽略启动段起点（按 0 起算）会得到不同读数。
  const naive = seconds => 120 - seconds
  assert.notEqual(naive(10), timerDisplay(10, timing))
  assert.notEqual(naive(130), timerDisplay(130, timing))
})

test('计时文本：正计时一位小数带 s，倒计时 n:m.k 且负号只在整体前', () => {
  assert.equal(formatTimerDisplay(12.34, 'countup'), '12.3s')
  assert.equal(formatTimerDisplay(12.35, 'countup'), '12.4s')
  assert.equal(formatTimerDisplay(0, 'countup'), '0.0s')
  assert.equal(formatTimerDisplay(-3, 'countup'), '0.0s', '正计时显示域不出现负实际时间')
  assert.equal(formatTimerDisplay(120, 'countdown'), '2:00.0')
  assert.equal(formatTimerDisplay(119.9, 'countdown'), '1:59.9')
  assert.equal(formatTimerDisplay(0, 'countdown'), '0:00.0')
  assert.equal(formatTimerDisplay(-1.2, 'countdown'), '-0:01.2')
  assert.equal(formatTimerDisplay(120, { mode: 'countdown' }), '2:00.0')

  // 四舍五入必须先进位再拆分钟；负零不保留负号。
  assert.equal(formatTimerDisplay(59.96, 'countdown'), '1:00.0')
  assert.equal(formatTimerDisplay(-59.96, 'countdown'), '-1:00.0')
  assert.equal(formatTimerDisplay(119.95, 'countdown'), '2:00.0')
  assert.equal(formatTimerDisplay(-0.05, 'countdown'), '-0:00.1')
  assert.equal(formatTimerDisplay(-0.04, 'countdown'), '0:00.0')
  assert.equal(formatTimerDisplay(null, 'countdown'), null)
  assert.equal(formatTimerDisplay(NaN, 'countup'), null)

  // 反向自证：直接截断会把 59.96 错显示成 0:59.9，且不会产生分钟进位。
  assert.notEqual(formatTimerDisplay(59.96, 'countdown'), '0:59.9')
})

test('计时输入：秒、s/秒与整体负分秒可解析，非法形态返回 null', () => {
  assert.equal(parseTimerInput('2:00.0'), 120)
  assert.equal(parseTimerInput('2:00'), 120)
  assert.equal(parseTimerInput('120 秒'), 120)
  assert.equal(parseTimerInput('120'), 120)
  assert.equal(parseTimerInput('12.3s'), 12.3)
  assert.equal(parseTimerInput('12.3 秒'), 12.3)
  assert.equal(parseTimerInput('-0:01.2'), -1.2)
  assert.equal(parseTimerInput('-2:00.0'), -120)
  assert.equal(parseTimerInput(' 2：00.0 '), 120)
  assert.equal(parseTimerInput(12.3), 12.3)
  for (const value of ['', 'abc', 'NaN', 'Infinity', '1e2', '0x10', '12.3.4', '1:2:3', '2:60', '-0:-01.2', '0:-01.2', null]) {
    assert.equal(parseTimerInput(value), null, `非法输入应保持不变：${String(value)}`)
  }

  const timing = { mode: 'countdown', startup: { start: 10, end: 20 }, practicalDuration: 120 }
  const overtimeText = formatTimerDisplay(timerDisplay(131.2, timing), 'countdown')
  assert.equal(overtimeText, '-0:01.2')
  close(timerToActual(parseTimerInput(overtimeText), timing), 131.2)
  assert.equal(timerToActual(parseTimerInput('2:00.0'), timing), 10, '启动段起点规则不变')
  assert.equal(timerToActual(parseTimerInput('-1.2'), { mode: 'countup' }), 0, '内部实际时间仍非负')
})

test('实战窗口伤害 + 超时伤害 = 总伤害；启动段是实战窗口子集，不重复相加', () => {
  const result = fixture()
  const summary = selectTimingSummary(result, fixtureTiming())
  assert.equal(summary.practicalStart, 10)
  assert.equal(summary.practicalEnd, 130)
  assert.equal(summary.practicalDamage, 750)
  assert.equal(summary.overtimeDamage, 100)
  assert.equal(summary.totalDamage, 850)
  assert.equal(summary.startupDamage, 100)
  assert.equal(summary.outputDamage, 750)
  assert.equal(summary.practicalDamage + summary.overtimeDamage, summary.totalDamage)
  assert.equal(summary.startupDamage + summary.outputDamage, summary.totalDamage)
  assert.ok(summary.startupDamage <= summary.practicalDamage, '启动段伤害必须是实战窗口伤害的子集')
  assert.equal(summary.startupStart, 10)
  assert.equal(summary.startupEnd, 15)
  assert.equal(summary.duration, 140)
  assert.equal(summary.engineTotal, 850)
  assert.ok(Math.abs(summary.residualDamage) < 1e-9)

  // 反向自证 1：把启动段再加一遍会超过总伤（所以它不能再加）。
  assert.notEqual(summary.startupDamage + summary.practicalDamage + summary.overtimeDamage, summary.totalDamage)
  // 反向自证 2：忽略启动段起点（朴素 0–120 窗口）会把 125 秒那一击误判成超时。
  const points = collectDamagePoints(result).points
  const naivePractical = sumDamage(points, 0, 120) + untimedDamage(points)
  assert.equal(naivePractical, 650)
  assert.notEqual(naivePractical, summary.practicalDamage)
  assert.equal(summary.practicalDamage - naivePractical, 100)
})

test('循环 DPS 只取第一轮完整循环；理想 DPS 取整轴', () => {
  const result = fixture()
  const summary = selectTimingSummary(result, fixtureTiming())
  assert.equal(summary.loopStart, 20)
  assert.equal(summary.loopEnd, 40)
  assert.equal(summary.loopDuration, 20)
  // 20 秒 200 + 30 秒 100 + 30 秒效应 50；40 秒那一击在循环段终点，按半开区间不算。
  assert.equal(summary.loopDamage, 350)
  assert.equal(summary.loopDps, 17.5)
  close(summary.practicalDps, 750 / 120)
  close(summary.idealDps, 850 / 140)
  assert.equal(summary.loopFallback, false)

  // 反向自证：拿整轴总伤算「循环 DPS」会得到另一个数，说明循环段真的只取第一轮。
  const naiveLoopDps = summary.totalDamage / summary.duration
  assert.notEqual(naiveLoopDps, summary.loopDps)
  close(naiveLoopDps, 850 / 140)
})

test('无循环段时安全回落：loopDps 为 null，实战/理想仍可用', () => {
  const summary = selectTimingSummary(fixture(), { axisTiming: { startup: { start: 10, end: 15 }, practicalDuration: 120 } })
  assert.equal(summary.loopStart, null)
  assert.equal(summary.loopEnd, null)
  assert.equal(summary.loopDuration, null)
  assert.equal(summary.loopDamage, 0)
  assert.equal(summary.loopDps, null)
  assert.equal(summary.loopFallback, true)
  assert.equal(summary.practicalDamage + summary.overtimeDamage, summary.totalDamage)
  assert.ok(summary.idealDps > 0)

  const rows = [{ t: 2, skill: 'a' }, { t: 1, skill: 'b' }]
  const copied = copyLoopSegment(rows, { axisTiming: {} }, 3, 0.5)
  assert.deepEqual(copied.map(row => row.t), [1, 2], '没有循环段时只排序、不追加')
  assert.equal(copied.length, 2)
})

test('复制循环段保持技能/事件/标记的相对间隔，并接在当前轴末', () => {
  const rows = [
    { t: 0, chr: 'a', skill: '进战' },
    { t: 8, chr: 'a', skill: 'r1' },
    { t: 10, chr: 'a', skill: 'a1' },
    { t: 12, chr: 'b', event: 'fieldEnter', mode: 'x' },
    { t: 13, chr: 'a', skill: '进战' },
    { t: 14, chr: 'a', skill: 'z1' },
    { t: 20, chr: 'a', skill: 'overtime' },
  ]
  const before = structuredClone(rows)
  const timing = { axisTiming: { loop: { start: 10, end: 15 }, copies: 3, gap: 0.5 } }
  const next = copyLoopSegment(rows, timing, 3, 0.5)
  assert.deepEqual(rows, before, '原数组不得被改写')
  assert.equal(next.length, 15, '原 7 行 + 2 份 × 4 行')
  const copied = next.filter(row => row.t > 20)
  assert.deepEqual(copied.map(row => [row.t, row.skill ?? row.event]), [
    [20.5, 'a1'], [22.5, 'fieldEnter'], [23.5, '进战'], [24.5, 'z1'],
    [26, 'a1'], [28, 'fieldEnter'], [29, '进战'], [30, 'z1'],
  ])
  for (const start of [20.5, 26]) {
    const block = next.filter(row => row.t >= start && row.t < start + 5)
    assert.deepEqual(block.map(row => row.t - start), [0, 2, 3, 4], '段内相对间隔必须保持')
  }
  const event = next.find(row => row.event === 'fieldEnter' && row.t === 22.5)
  assert.equal(event.chr, 'b')
  assert.equal(event.mode, 'x')
  assert.equal(next.filter(row => row.event && row.t > 20).length, 2, '事件行一起复制')
  assert.equal(next.filter(row => row.skill === '进战').length, 4, '循环段内标记原行＋两份副本')
  assert.equal(next.filter(row => row.skill === '进战' && row.t > 20).length, 2)
  assert.equal(next.filter(row => row.skill === '进战' && row.t === 0).length, 1, '循环段外的进战标记不复制')

  // 同刻稳定排序：原行在前，副本在后。
  const tied = copyLoopSegment(
    [{ t: 5, id: 'original' }, { t: 1, id: 'loop' }, { t: 5, id: 'late' }],
    { axisTiming: { loop: { start: 1, end: 2 } } }, 2, 0)
  assert.deepEqual(tied.map(row => row.id), ['loop', 'original', 'late', 'loop'])

  // 反向自证 1：把启动段也算进循环区间会多复制行（8 秒那一行）。
  const wrongRange = copyRowsInTimeRange(rows, 8, 15, 3, 0.5, 20.5)
  assert.equal(wrongRange.length, 17)
  assert.ok(wrongRange.length > next.length)
  // 反向自证 2：gap 为 0 时第一份副本紧贴轴末（20 秒），与 gap=0.5 不同。
  const tight = copyLoopSegment(rows, { axisTiming: { loop: { start: 10, end: 15 } } }, 2, 0)
  assert.equal(tight.filter(row => row.t === 20).length, 2)
  assert.equal(tight.filter(row => row.t === 20)[0].skill, 'overtime')
  assert.equal(tight.filter(row => row.t === 20)[1].skill, 'a1')
})

test('时间区间复制是通用原语，既有 copySegmentRows 行为不变', () => {
  const rows = [{ t: 1, id: 'a' }, { t: 2, id: 'b' }, { t: 4, id: 'c' }]
  assert.deepEqual(copySegmentRows(rows, 1, 2, 2, 1).map(row => [row.t, row.id]), [
    [1, 'a'], [2, 'b'], [3, 'a'], [4, 'c'], [4, 'b'],
  ])
  assert.throws(() => copySegmentRows(rows, 1, 2, 1, 1), RangeError)

  assert.deepEqual(copyRowsInTimeRange(rows, 1, 4, 2, 1, 10).map(row => [row.t, row.id]), [
    [1, 'a'], [2, 'b'], [4, 'c'], [10, 'a'], [11, 'b'],
  ])
  assert.equal(copyRowsInTimeRange(rows, 5, 6, 2, 1, 10).length, 3, '区间内没有行时安全回落')
  assert.throws(() => copyRowsInTimeRange(rows, 4, 1, 2, 1, 10), RangeError)
  assert.throws(() => copyRowsInTimeRange(rows, 1, 4, 51, 1, 10), RangeError)
  assert.throws(() => copyLoopSegment(rows, { axisTiming: { loop: { start: 1, end: 4 } } }, 2.5, 0.5), RangeError)
  assert.throws(() => copyLoopSegment(rows, { axisTiming: { loop: { start: 1, end: 4 } } }, 2, -0.1), RangeError)
})

test('生产结果上两本账不重复计数，实战+超时=总伤，理想 DPS 取整轴', () => {
  const input = getPresetInput('plan_zanfei')
  const result = simulateAxis(input)
  const summary = selectTimingSummary(result, {
    axisTiming: { startup: { start: 0, end: 2 }, loop: { start: 2, end: 10 }, practicalDuration: 10 },
  })
  const collected = collectDamagePoints(result)
  assert.equal(collected.duplicates, 0)
  close(sumDamage(collected.points, -Infinity, Infinity), result.total, 1e-6)
  close(result.direct + result.effect, result.total, 1e-6)
  close(summary.totalDamage, result.total, 1e-6)
  close(summary.practicalDamage + summary.overtimeDamage, summary.totalDamage, 1e-9)
  assert.ok(summary.overtimeDamage > 0, '10 秒窗口之后必须有超时伤害')
  assert.ok(summary.startupDamage > 0, '启动段必须命中')
  assert.ok(summary.startupDamage <= summary.practicalDamage)
  assert.ok(summary.loopDamage > 0 && summary.loopDamage < summary.totalDamage)
  close(summary.practicalDps, summary.practicalDamage / 10)
  close(summary.loopDps, summary.loopDamage / 8)
  close(summary.idealDps, summary.totalDamage / result.duration)
  assert.equal(summary.duration, result.duration)
  close(summary.startupDamage + summary.outputDamage, summary.totalDamage, 1e-9)
  // 反向自证：直伤 + 两倍效应 ≠ 总伤 —— 说明两本账是并列关系，不能再把效应加一次。
  assert.notEqual(result.total, result.direct + result.effect * 2)
})