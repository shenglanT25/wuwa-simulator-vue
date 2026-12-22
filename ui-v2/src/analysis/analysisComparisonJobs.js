import { simulateAxis } from '../engine/bridge.js'
import { selectTimingSummary } from '../rotation/axisTiming.js'
import { analysisCurve, selectAnalysisLedger } from './analysisLedger.js'
import { comparisonMetrics, inputSignature } from './analysisComparison.js'

const yieldFrame = () => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve)
  else setTimeout(resolve, 0)
})
const abortError = () => Object.assign(new Error('对比已取消。'), { name: 'AbortError' })

export function comparisonCurve(snapshot) {
  const ledger = selectAnalysisLedger(snapshot)
  return { ...analysisCurve(ledger.records, snapshot.result.total), duration: ledger.range.end }
}

function calculate(input, name, members, simulateAxisFn) {
  const result = simulateAxisFn(input)
  const snapshot = { input, result, members, name }
  const curve = comparisonCurve(snapshot)
  return { input, result, members, name, metrics: comparisonMetrics({ input, result }), curve, duration: curve.duration }
}

export function createComparisonJobs({
  snapshotFor, simulateAxisFn = simulateAxis, onProgress = () => {}, frame = yieldFrame, capacity = 40,
} = {}) {
  let generation = 0
  const cache = new Map()
  async function run(scenarios, { signal, detail = true, isCurrent = () => true } = {}) {
    const run = ++generation, results = []
    for (let index = 0; index < scenarios.length; index++) {
      const item = scenarios[index]
      if (signal?.aborted || generation !== run || !isCurrent()) throw abortError()
      const key = inputSignature(item.input)
      const cacheKey = `${item.sourceKey ?? item.key}:${key}`
      let value = cache.get(cacheKey)
      try {
        if (!value) {
          const input = JSON.parse(JSON.stringify(item.input))
          const calculated = calculate(input, item.name, item.members ?? [], simulateAxisFn)
          value = { ...calculated, cacheKey }
          cache.set(cacheKey, value)
          while (cache.size > capacity) cache.delete(cache.keys().next().value)
        }
        results.push({ ...item, ...value, input: value.input,
          snapshot: detail ? { input: value.input, result: value.result, members: value.members, name: value.name } : null })
      } catch (cause) {
        results.push({ ...item, input: item.input, snapshot: null, metrics: {}, curve: { points: [], duration: 0, unexplained: null }, error: cause?.message ?? String(cause) })
      }
      onProgress({ completed: index + 1, total: scenarios.length, label: item.name })
      if ((index + 1) % 2 === 0 && index + 1 < scenarios.length) await frame()
    }
    if (signal?.aborted || generation !== run || !isCurrent()) throw abortError()
    return results
  }
  async function source(key, options) {
    if (!snapshotFor) throw new Error('方案快照读取入口未连接。')
    return snapshotFor(key, options)
  }
  function reset() { generation++; cache.clear() }
  return { run, source, reset }
}
