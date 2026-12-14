import { computed, getCurrentInstance, onBeforeUnmount, ref, shallowRef } from 'vue'
import { collectRankingCandidates, computeRanking, filterAndSortRanking } from './axisRanking.js'

export function useAxisRanking(options = {}) {
  const cache = options.cache ?? new Map()
  const rows = shallowRef([])
  const candidates = shallowRef([])
  const loading = ref(false)
  const progress = ref({ completed: 0, total: 0 })
  const error = ref('')
  const query = ref('')
  const source = ref('all')
  const sort = ref('dps')
  let controller = null
  let runToken = 0

  const filtered = computed(() => filterAndSortRanking(rows.value, {
    search: query.value,
    source: source.value,
    sort: sort.value,
  }))

  function cancel() {
    runToken++
    controller?.abort()
    controller = null
    loading.value = false
  }

  async function refresh(context, runtime = {}) {
    cancel()
    const token = ++runToken
    controller = new AbortController()
    loading.value = true
    error.value = ''
    rows.value = []
    progress.value = { completed: 0, total: 0 }
    try {
      const list = collectRankingCandidates(context)
      candidates.value = list
      progress.value = { completed: 0, total: list.length }
      const result = await computeRanking(list, {
        ...runtime,
        resourceRules: context.resourceRules,
        selectTimingSummaryFn: context.selectTimingSummaryFn,
        cache,
        signal: controller.signal,
        onProgress: next => { if (token === runToken) progress.value = next },
      })
      if (token !== runToken) return []
      rows.value = result
      return result
    } catch (cause) {
      if (token !== runToken || cause?.name === 'AbortError') return []
      error.value = cause?.message ?? String(cause)
      return []
    } finally {
      if (token === runToken) loading.value = false
    }
  }

  if (getCurrentInstance()) onBeforeUnmount(cancel)
  return { rows, candidates, loading, progress, error, query, source, sort, filtered, refresh, cancel, cache }
}
