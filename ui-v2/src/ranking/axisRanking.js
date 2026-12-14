import { getPresetInput, getTeamView, simulateAxis } from '../engine/bridge.js'

const sourceLabels = { preset: '已核验', plan: '自建', draft: '当前草稿' }
const sourceOrder = { preset: 0, plan: 1, draft: 2 }
function labelOf(base) {
  if (base.source !== 'preset') return sourceLabels[base.source]
  return base.category === 'pending' ? '待核验' : '已核验'
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]))
  }
  return value
}

export function stableRankingString(value) {
  return JSON.stringify(canonicalize(value))
}

export function hashRankingText(text) {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function rankingCacheKey(input, resourceRules = input?.resourceRules) {
  return hashRankingText(stableRankingString({ input, resourceRules: resourceRules ?? null }))
}

function withRules(input, resourceRules) {
  if (!input || resourceRules === undefined) return input
  return { ...input, resourceRules }
}

function teamOf(input, catalog, getTeamViewFn) {
  try {
    const names = new Map((catalog?.characters ?? []).map(member => [member.key, member.name]))
    return getTeamViewFn(input).map(member => names.get(member.key) ?? member.name).join(' / ') || '未知队伍'
  } catch {
    return '未知队伍'
  }
}

function candidate(base, input, context) {
  return {
    ...base,
    input,
    team: teamOf(input, context.catalog, context.getTeamViewFn),
    sourceLabel: labelOf(base),
    sourceOrder: sourceOrder[base.source],
    status: input ? 'pending' : 'error',
    error: input ? '' : '无法读取计算输入',
  }
}

export function listAxisSources(catalog, plans, draft) {
  const sources = (catalog?.presets ?? []).filter(preset => !preset.hidden).map(preset => ({
    id: `preset:${preset.id}`, key: `preset:${preset.id}`, name: preset.name,
    source: 'preset', category: preset.category || 'verified', load: { type: 'preset', id: preset.id },
  }))
  for (const plan of plans ?? []) sources.push({ id: `plan:${plan.name}`, key: `plan:${plan.name}`, name: plan.name,
    source: 'plan', load: { type: 'plan', name: plan.name }, input: plan.input })
  if (draft) sources.push({ id: 'draft:current', key: 'draft:current', name: '当前草稿',
    source: 'draft', load: { type: 'draft' }, input: draft })
  return sources
}

export function collectRankingCandidates(context = {}) {
  const { catalog, workspace, team, resourceRules, getPresetInputFn = getPresetInput, getTeamViewFn = getTeamView } = context
  return listAxisSources(catalog, workspace?.plans?.value, team?.current?.value?.input).map(({ input: stored, ...base }) => {
    let input = stored ?? null
    let error = ''
    if (base.source === 'preset') {
      try { input = getPresetInputFn(base.load.id) }
      catch (cause) { error = `无法读取预设：${cause?.message ?? cause}` }
    }
    const row = candidate(base, withRules(input, resourceRules), { ...context, getTeamViewFn })
    if (error) row.error = error
    return row
  })
}

const defaultSchedule = () => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve)
  else setTimeout(resolve, 0)
})

function abortError() {
  const error = new Error('排行计算已取消')
  error.name = 'AbortError'
  return error
}

export async function computeRanking(candidates, options = {}) {
  const {
    simulateAxisFn = simulateAxis,
    selectTimingSummaryFn,
    resourceRules,
    cache = new Map(),
    schedule = defaultSchedule,
    onProgress,
    signal,
  } = options
  const results = new Array(candidates.length)
  let completed = 0
  for (const [index, item] of candidates.entries()) {
    if (signal?.aborted) throw abortError()
    let row = { ...item, status: item.status === 'error' ? 'error' : 'pending', error: item.error ?? '' }
    if (row.status !== 'error') {
      const key = rankingCacheKey(item.input, resourceRules)
      if (cache.has(key)) row = { ...row, ...cache.get(key), status: 'ready', error: '' }
      else {
        await schedule()
        if (signal?.aborted) throw abortError()
        try {
          const result = simulateAxisFn(item.input)
          if (![result.total, result.direct, result.effect].every(Number.isFinite)) throw new Error('计算结果包含无效伤害')
          const duration = Number.isFinite(result.duration) ? result.duration : null
          const metrics = {
            total: result.total,
            direct: result.direct,
            effect: result.effect,
            duration,
            dps: duration > 0 ? result.total / duration : null,
          }
          const timing = result.timingSummary ?? result.axisTimingSummary
            ?? (selectTimingSummaryFn ? selectTimingSummaryFn(result, item.input) : null)
          if (timing) for (const key of ['practicalDps', 'loopDps', 'idealDps']) {
            if (Number.isFinite(timing[key])) metrics[key] = timing[key]
          }
          cache.set(key, metrics)
          row = { ...row, ...metrics, status: 'ready', error: '' }
        } catch (cause) {
          row = { ...row, status: 'error', error: cause?.message ?? String(cause) }
        }
      }
    }
    results[index] = row
    completed++
    onProgress?.({ completed, total: candidates.length, current: row.name })
  }
  return results
}

export function filterAndSortRanking(rows, options = {}) {
  const { search = '', source = 'all', sort = 'dps', direction = '' } = options
  const query = String(search).trim().toLocaleLowerCase('zh-CN')
  const factor = direction || (sort === 'name' ? 1 : -1)
  const filtered = rows.filter(row => (source === 'all' || row.source === source)
    && (!query || String(row.name).toLocaleLowerCase('zh-CN').includes(query)))
  const sortValue = (row, key) => ['practicalDps', 'loopDps', 'idealDps'].includes(key) && row[key] == null ? row.dps : row[key]
  return filtered.sort((left, right) => {
    if (left.status !== right.status) return left.status === 'ready' ? -1 : 1
    let compared = 0
    if (sort === 'name') compared = String(left.name).localeCompare(String(right.name), 'zh-CN')
    else {
      const a = sortValue(left, sort)
      const b = sortValue(right, sort)
      if (a == null && b == null) compared = 0
      else if (a == null) compared = 1
      else if (b == null) compared = -1
      else compared = a - b
    }
    if (!compared) compared = String(left.name).localeCompare(String(right.name), 'zh-CN')
    return compared * factor
  }).map((row, index) => ({ ...row, rank: row.status === 'ready' ? index + 1 : null }))
}
