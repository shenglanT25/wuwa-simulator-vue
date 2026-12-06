import { computed, ref } from 'vue'
import { buildBuffLanesFromRows } from './buffLaneModel.js'

// Buff 时间泳道（桌面表格右侧）的桥接：列 = 来源技能，竖线 = 该 Buff 的持续时间。
// 数据来自引擎旁路的 buffWindowHistory（只读观测），这里只做坐标换算与点击路由，不改任何计算。
// 坐标：泳道是表格的兄弟节点、从表格顶部（含 <thead>）起画，所以偏移与总高都要加表头高度。
export function useBuffLanes(props, { displayItems, offsetOf, offsetAtTime, totalHeight, headerHeight, rowSkill, openRow, openEvent }) {
  const expanded = ref(false)
  const sourceNames = computed(() => new Map(props.rows.map(row => [
    row.rowIndex, rowSkill(row)?.name ?? row.skill ?? `第 ${row.rowIndex + 1} 步`,
  ])))
  const lanes = computed(() => {
    if (!props.result?.buffWindowHistory?.length) return []
    // buildBuffLanes 返回 { lanes, windows, … }；组件只吃 lanes 数组。
    return buildBuffLanesFromRows(props.result.buffWindowHistory, props.rows, sourceNames.value,
      { duration: props.result.duration }).lanes
  })
  // 泳道给的 sourceRowIdx 是轴行下标，offsetOf 吃的是展示列表下标（派生小行占位也算在内）。
  const displayIndexOfRow = computed(() => {
    const map = new Map()
    displayItems.value.forEach((item, index) => { if (item.kind === 'row') map.set(item.row.rowIndex, index) })
    return map
  })
  const offsetOfRow = rowIndex => headerHeight.value + offsetOf(displayIndexOfRow.value.get(rowIndex) ?? rowIndex)
  const offsetAt = time => headerHeight.value + offsetAtTime(time)
  const height = computed(() => headerHeight.value + totalHeight.value)
  // 点击竖线：技能行开行检查器、事件行开事件编辑器；sourceRowIdx 为 null（来源不明）不跳转。
  function select({ sourceRowIdx } = {}) {
    const row = sourceRowIdx == null ? null : props.rows[sourceRowIdx]
    if (!row) return
    if (row.event) openEvent(row)
    else openRow(row)
  }
  return { expanded, sourceNames, lanes, offsetOfRow, offsetAt, height, select }
}