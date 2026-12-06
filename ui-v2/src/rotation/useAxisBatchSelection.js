import { computed, ref, watch } from 'vue'

export function useAxisBatchSelection(rows) {
  const batchMode = ref(false)
  const selectedKeys = ref(new Set())
  const lastSelectedKey = ref(null)
  const selectedCount = computed(() => selectedKeys.value.size)
  const allSelected = computed(() => rows.value.length > 0 && selectedCount.value === rows.value.length)
  const hasSelection = computed(() => selectedCount.value > 0)

  function prune() {
    const valid = new Set(rows.value.map(row => row.key))
    const next = new Set([...selectedKeys.value].filter(key => valid.has(key)))
    if (next.size !== selectedKeys.value.size) selectedKeys.value = next
    if (lastSelectedKey.value != null && !valid.has(lastSelectedKey.value)) lastSelectedKey.value = null
  }
  watch(rows, prune, { flush: 'sync' })

  function enter() {
    batchMode.value = true
  }
  function exit() {
    batchMode.value = false
    selectedKeys.value = new Set()
    lastSelectedKey.value = null
  }
  function toggle(key, checked, shiftKey = false) {
    if (!batchMode.value) enter()
    const list = rows.value
    const index = list.findIndex(row => row.key === key)
    if (index < 0) return
    if (shiftKey && lastSelectedKey.value != null) {
      const anchor = list.findIndex(row => row.key === lastSelectedKey.value)
      if (anchor >= 0) {
        const next = new Set(selectedKeys.value)
        for (let i = Math.min(anchor, index); i <= Math.max(anchor, index); i++) {
          if (checked) next.add(list[i].key)
          else next.delete(list[i].key)
        }
        selectedKeys.value = next
        return
      }
    }
    const next = new Set(selectedKeys.value)
    if (checked) next.add(key)
    else next.delete(key)
    selectedKeys.value = next
    lastSelectedKey.value = key
  }
  function selectAll() {
    if (!batchMode.value) enter()
    selectedKeys.value = new Set(rows.value.map(row => row.key))
  }
  function invert() {
    if (!batchMode.value) enter()
    selectedKeys.value = new Set(rows.value.filter(row => !selectedKeys.value.has(row.key)).map(row => row.key))
  }
  function clear() {
    selectedKeys.value = new Set()
    lastSelectedKey.value = null
  }
  return { batchMode, selectedKeys, selectedCount, allSelected, hasSelection, lastSelectedKey,
    enter, exit, toggle, selectAll, invert, clear }
}
