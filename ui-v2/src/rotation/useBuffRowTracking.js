import { computed, ref, watch } from 'vue'
import { buildBuffRowTracking } from './buffRowTracking.js'

export function useBuffRowTracking(props, { openRow, openEvent }) {
  const selected = ref(''), inspections = ref(null), error = ref(false)
  watch(() => props.result, () => { inspections.value = null; error.value = false })
  const model = computed(() => buildBuffRowTracking(props.result, props.rows, inspections.value ?? []))
  const selectedBuff = computed(() => selected.value ? model.value.options.find(item => item.id === selected.value) : null)
  watch(selectedBuff, value => { if (!value) selected.value = '' })
  const windows = computed(() => model.value.byId.get(selected.value) ?? [])
  function loadCandidates() {
    error.value = false
    try {
      inspections.value = props.rotation.inspectAxis()
      error.value = inspections.value.some(item => item.error)
    } catch {
      inspections.value = null
      error.value = true
    }
  }
  function hideCandidates() { inspections.value = null; error.value = false }
  function cells(item) {
    const entries = item.kind === 'row' ? model.value.forRow(item.row.rowIndex) : model.value.forHits(item.group ?? item.hit)
    return selected.value ? entries.filter(entry => entry.id === selected.value) : entries
  }
  function selectSource(index) {
    const row = props.rows.find(item => item.rowIndex === index)
    if (row?.event) openEvent(row)
    else if (row) openRow(row)
  }
  return { selected, selectedBuff, options: computed(() => model.value.options), windows, inspections, error, loadCandidates, hideCandidates, cells, selectSource }
}
