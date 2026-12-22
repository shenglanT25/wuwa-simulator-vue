import { computed, shallowRef, watch } from 'vue'
import { getPresetInput, getTeamView, simulateAxis } from '../engine/bridge.js'
import { clonePlain } from '../utils/clonePlain.js'
import { listAxisSources, stableRankingString } from '../ranking/axisRanking.js'

export const currentDraftKey = 'draft:current'
const groups = { draft: '当前草稿', plan: '自建轴', preset: '已核验轴' }
const order = ['draft', 'plan', 'preset']
const groupOf = source => source.source === 'preset'
  ? (source.category === 'pending' ? '待核验轴' : '已核验轴') : groups[source.source]
const yieldFrame = () => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve)
  else setTimeout(resolve, 0)
})

export function analysisSources(catalog, plans, draft) {
  return listAxisSources(catalog, plans, draft?.input)
    .map(source => ({ ...source, group: groupOf(source) }))
    .sort((left, right) => order.indexOf(left.source) - order.indexOf(right.source))
}

export function readAnalysisInput(source, draft, readPreset = getPresetInput) {
  const input = source?.source === 'preset' ? readPreset(source.load.id)
    : source?.source === 'draft' ? draft?.input ?? source?.input : source?.input
  if (!input) throw new Error('找不到该方案的计算输入。')
  return clonePlain(input)
}

export function inputForAnalysisSource(source, readPreset = getPresetInput) {
  return readAnalysisInput(source, undefined, readPreset)
}

export function simulateAnalysisInput(input, name, runtime = {}) {
  const copy = clonePlain(input)
  const result = (runtime.simulateAxisFn ?? simulateAxis)(copy)
  const members = (runtime.getTeamViewFn ?? getTeamView)(copy)
  return { input: copy, result, members, name, inputSignature: stableRankingString(copy) }
}

const abortError = () => Object.assign(new Error('读取已取消。'), { name: 'AbortError' })

export function useAnalysisSources(props) {
  const sources = computed(() => analysisSources(props.catalog, props.plans, props.draft))
  const sourceKey = shallowRef(currentDraftKey)
  const sourceSnapshot = shallowRef(props.draft)
  const variant = shallowRef(null)
  const error = shallowRef('')
  const busy = shallowRef(false)
  let generation = 0
  const cache = new Map()
  const source = computed(() => sources.value.find(item => item.key === sourceKey.value))
  const baseSnapshot = computed(() => sourceKey.value === currentDraftKey ? props.draft : sourceSnapshot.value)
  const snapshot = computed(() => variant.value ?? baseSnapshot.value)
  const name = computed(() => variant.value?.name ?? (sourceKey.value === currentDraftKey ? props.draftName : source.value?.name) ?? '当前草稿')
  const group = computed(() => variant.value?.group ?? source.value?.group ?? '当前草稿')

  async function snapshotInput(value, name, { signal, cacheKey = '' } = {}) {
    const input = clonePlain(value)
    const signature = stableRankingString(input)
    const key = `${cacheKey}:${signature}`
    const cached = cache.get(key)
    if (cached) return cached
    await yieldFrame()
    if (signal?.aborted) throw abortError()
    const result = simulateAxis(input)
    if (signal?.aborted) throw abortError()
    const snapshot = { input, result, members: getTeamView(input), name, inputSignature: signature }
    cache.set(key, snapshot)
    while (cache.size > 8) cache.delete(cache.keys().next().value)
    return snapshot
  }
  async function snapshotFor(key, options = {}) {
    if (key === currentDraftKey) return props.draft
    const item = sources.value.find(candidate => candidate.key === key)
    if (!item) return null
    const input = inputForAnalysisSource(item, options.getPresetInputFn)
    if (options.resourceRules && item.source === 'preset') input.resourceRules = clonePlain(options.resourceRules)
    return snapshotInput(input, item.name, { signal: options.signal, cacheKey: key })
  }
  async function selectSource(key, options = {}) {
    if (key === currentDraftKey) {
      generation++
      sourceKey.value = key
      sourceSnapshot.value = props.draft
      variant.value = null
      busy.value = false
      error.value = ''
      return true
    }
    const item = sources.value.find(candidate => candidate.key === key)
    if (!item) {
      generation++
      sourceKey.value = currentDraftKey
      sourceSnapshot.value = props.draft
      variant.value = null
      busy.value = false
      error.value = '所选方案已删除，已返回当前草稿。'
      return false
    }
    if (!options.force && sourceKey.value === key && sourceSnapshot.value?.inputSignature === stableRankingString(item.source === 'preset' ? inputForAnalysisSource(item) : item.input)) return true
    const request = ++generation
    sourceKey.value = key
    variant.value = null
    sourceSnapshot.value = null
    busy.value = true
    error.value = ''
    try {
      const resolved = await snapshotFor(key, options)
      if (request !== generation || sourceKey.value !== key) return false
      if (!resolved) throw new Error('无法读取该方案的计算输入。')
      sourceSnapshot.value = resolved
      return true
    } catch (cause) {
      if (request === generation && cause?.name !== 'AbortError') error.value = `无法分析方案：${cause?.message ?? cause}`
      return false
    } finally {
      if (request === generation) busy.value = false
    }
  }
  watch(sources, () => {
    if (sourceKey.value === currentDraftKey) return
    if (!source.value) {
      generation++
      sourceKey.value = currentDraftKey
      sourceSnapshot.value = props.draft
      variant.value = null
      busy.value = false
      error.value = '所选方案已删除，已返回当前草稿。'
      return
    }
    const input = source.value.source === 'preset' ? null : source.value.input
    if (input && sourceSnapshot.value?.inputSignature !== stableRankingString(input) && props.active) selectSource(sourceKey.value, { force: true })
  }, { deep: true })
  watch(() => props.draftVersion, () => {
    if (sourceKey.value === currentDraftKey) { sourceSnapshot.value = props.draft; variant.value = null }
  })
  watch(() => props.active, active => {
    if (!active) { generation++; busy.value = false; cache.clear() }
    else if (sourceKey.value !== currentDraftKey && source.value && !sourceSnapshot.value) selectSource(sourceKey.value, { force: true })
  })
  function viewVariant(value) { variant.value = value ? { ...value, group: '试算变体' } : null; error.value = '' }
  function resetCache() { generation++; busy.value = false; cache.clear(); variant.value = null }
  return { sources, sourceKey, source, snapshot, baseSnapshot, name, group, error, busy,
    selectSource, snapshotFor, snapshotInput, viewVariant, resetCache }
}
