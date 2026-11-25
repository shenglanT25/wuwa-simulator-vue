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

  function appendSkill(chr, skill) {
    const state = current.value
    const member = state?.members.find(member => member.key === chr)
    if (!member?.skills.some(entry => entry.id === skill)) return false
    const source = state.input.rows
    // 沿用原版新增动作的半秒间隔，空轴从零秒开始。
    const t = source.length ? Number((source.at(-1).t + 0.5).toFixed(2)) : 0
    // 导入轴沿用同一角色原有的键，避免动态 Buff 标识因别名变化。
    const actor = source.findLast(row => row.chr === chr || row.chr === member.name)?.chr ?? chr
    return replaceRows([...source, { t, chr: actor, skill, mult: null, times: 1, res: 0 }])
  }

  return { rows, edit, appendSkill }
}
