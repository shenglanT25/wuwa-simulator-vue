// 同刻顺序只属于展示层：不改轴输入、事件结构或引擎排序。
// 展示列表已按时间稳定排序；同一秒内的手动轴行保持轴内先后顺序。
export function axisSecond(time) {
  const value = Number(time)
  return Number.isFinite(value) ? Math.floor(value + 1e-9) : null
}

export function annotateAxisOrder(items) {
  const annotated = items.map(item => ({ ...item }))
  for (let start = 0; start < annotated.length;) {
    const second = axisSecond(annotated[start].t)
    let end = start + 1
    while (end < annotated.length && axisSecond(annotated[end].t) === second) end++
    const group = annotated.slice(start, end)
    const rowCount = group.filter(item => item.kind === 'row').length
    if (second !== null && rowCount > 1) {
      let position = 0
      for (const [index, item] of group.entries()) {
        const isRow = item.kind === 'row'
        if (isRow) position++
        const step = isRow ? (Number.isInteger(item.row?.rowIndex) ? item.row.rowIndex + 1 : position) : null
        item.orderGroup = second
        item.orderCount = rowCount
        item.orderPosition = isRow ? position : 0
        item.orderEdge = index === 0 ? 'start' : index === group.length - 1 ? 'end' : 'middle'
        item.orderTitle = isRow
          ? `同一秒（${second}–${second + 1} 秒）共 ${rowCount} 个轴行，按轴内先后顺序执行；第 ${step} 步是同刻第 ${position} 位。`
          : ''
      }
    }
    start = end
  }
  return annotated
}

export function countMovedRows(before, after) {
  const previous = new Map(before.map((key, index) => [key, index]))
  let moved = 0
  for (const [index, key] of after.entries()) {
    if (previous.has(key) && previous.get(key) !== index) moved++
  }
  return moved
}

export function sortNoticeMessage(moved) {
  return Number.isInteger(moved) && moved > 0
    ? `已按时间排序，${moved} 行位置变化；同一秒内仍按轴内先后顺序执行。`
    : ''
}
