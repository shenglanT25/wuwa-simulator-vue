// 伤害按时间汇总的唯一入口。
// 引擎有两本账：`hits[]`（直伤，ledger.cum）与 `effectDetails[]`（异常效应，effTotal），
// `result.total = direct + effect`，两本账互不包含。这里只做「逐条打点 → 半开区间求和」，
// 每个时间窗口互不重叠，所以窗口之间不会重复计数；启动段 / 循环段是**统计视图**，
// 与实战窗口重叠，调用方不得把它们再加一遍。
const finite = value => typeof value === 'number' && Number.isFinite(value)

function pointOf(record, kind) {
  const damage = Number(record?.dmg)
  if (!finite(damage)) return null
  const time = Number(record?.t)
  return { t: finite(time) ? time : null, damage, kind, chr: record?.chr ?? null }
}

// 同一对象若被两本账同时引用（不应发生）只算一次；`duplicates` 供测试与诊断读取。
export function collectDamagePoints(result) {
  const points = []
  const seen = new WeakSet()
  let duplicates = 0
  const add = (record, kind) => {
    if (!record || typeof record !== 'object') return
    if (seen.has(record)) { duplicates++; return }
    seen.add(record)
    const point = pointOf(record, kind)
    if (point) points.push(point)
  }
  for (const hit of result?.hits ?? []) add(hit, 'hit')
  for (const effect of result?.effectDetails ?? []) add(effect, 'effect')
  return { points, duplicates }
}

// 半开区间 [from, to)：起含止不含。这样 [.., practicalEnd) 与 [practicalEnd, ..) 正好分区，
// 边界上的伤害只落一次。`to = Infinity` 表示轴末之后全部算入。
export function sumDamage(points, from = -Infinity, to = Infinity) {
  const start = finite(from) ? from : -Infinity
  const end = finite(to) ? to : Infinity
  let sum = 0
  for (const point of points) {
    if (point.t === null || point.t < start || point.t >= end) continue
    sum += point.damage
  }
  return sum
}

export function untimedDamage(points) {
  let sum = 0
  for (const point of points) if (point.t === null) sum += point.damage
  return sum
}

export function lastDamageTime(points) {
  let last = 0
  for (const point of points) if (point.t !== null) last = Math.max(last, point.t)
  return last
}

// 理想 DPS 的分母：优先取引擎结算时长（含尾段），缺失时退回最后一条伤害或轴行时刻。
export function damageDuration(result, input, points) {
  const engineDuration = Number(result?.duration)
  if (finite(engineDuration) && engineDuration > 0) return engineDuration
  let last = lastDamageTime(points)
  for (const row of Array.isArray(input?.rows) ? input.rows : []) {
    const time = Number(row?.t)
    if (finite(time)) last = Math.max(last, time)
  }
  return Math.max(0, last)
}