import { getPresetInput, getTeamView, simulateAxis } from '../engine/bridge.js'
import { clonePlain } from '../utils/clonePlain.js'
import { listAxisSources, stableRankingString } from '../ranking/axisRanking.js'

const abortError = () => Object.assign(new Error('读取已取消。'), { name: 'AbortError' })
const nextFrame = () => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve)
  else setTimeout(resolve, 0)
})

export function createAxisAnalysisSnapshotReader({ catalog, getPlans, getDraft,
  getPresetInputFn = getPresetInput, simulateAxisFn = simulateAxis, getTeamViewFn = getTeamView, capacity = 8 } = {}) {
  const cache = new Map()
  async function fromInput(value, name = '试算变体', options = {}) {
    const input = clonePlain(value)
    const signature = stableRankingString(input)
    const key = `${options.cacheKey ?? 'variant'}:${signature}`
    if (options.cache !== false && cache.has(key)) return cache.get(key)
    await nextFrame()
    if (options.signal?.aborted) throw abortError()
    const result = simulateAxisFn(input)
    if (options.signal?.aborted) throw abortError()
    const snapshot = { input, result, members: getTeamViewFn(input), name, inputSignature: signature }
    if (options.cache !== false) {
      cache.set(key, snapshot)
      while (cache.size > capacity) cache.delete(cache.keys().next().value)
    }
    return snapshot
  }
  async function source(key, options = {}) {
    if (key === 'draft:current') return getDraft() ?? null
    const candidates = listAxisSources(catalog, getPlans?.() ?? [], getDraft()?.input)
    const item = candidates.find(candidate => candidate.key === key)
    if (!item) return null
    return fromInput(item.source === 'preset' ? getPresetInputFn(item.load.id) : item.input, item.name,
      { ...options, cacheKey: key })
  }
  return { source, fromInput, clear: () => cache.clear() }
}
