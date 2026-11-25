import { computed } from 'vue'
import { selectDamageRows } from '../engine/selectors.js'

export function createRotationStore({ current, replaceRows }) {
  const keys = new WeakMap()
  let nextKey = 0

  function keyOf(row) {
    if (!keys.has(row)) keys.set(row, ++nextKey)
    return keys.get(row)
  }

  const rows = computed(() => {
    const state = current.value
    if (!state) return []
    return selectDamageRows(state.result).map((row, index) => ({
      ...row, key: keyOf(state.input.rows[index]),
    }))
  })

  function edit(action, key) {
    const source = current.value?.input.rows ?? []
    const index = source.findIndex(row => keyOf(row) === key)
    if (index < 0) return false
    const next = [...source]
    if (action === 'copy') {
      next.splice(index + 1, 0, structuredClone(source[index]))
    } else if (action === 'delete') {
      next.splice(index, 1)
    } else if (action === 'up' || action === 'down') {
      const target = index + (action === 'up' ? -1 : 1)
      if (target < 0 || target >= next.length) return false
      // 引擎按时刻排事件。交换两步所在的时刻，调序才会进入计算。
      next[index] = { ...source[target], t: source[index].t }
      next[target] = { ...source[index], t: source[target].t }
      keys.set(next[index], keyOf(source[target]))
      keys.set(next[target], key)
    } else {
      return false
    }
    return replaceRows(next)
  }

  return { rows, edit }
}
