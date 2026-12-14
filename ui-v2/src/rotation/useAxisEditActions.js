import { sortNoticeMessage } from './axisOrder.js'

export function useAxisEditActions({ props, batch, copyFeedback, focusRow, sortNotice, focusedKey, markEdited }) {
  function undo() {
    if (props.history?.undo()) copyFeedback.clear()
  }
  function redo() {
    if (props.history?.redo()) copyFeedback.clear()
  }
  function undoCopy() {
    if (props.history?.undo()) copyFeedback.clear()
  }
  function copyLoop(timing) {
    const result = props.copyLoop?.(timing)
    if (result?.ok) copyFeedback.accept(result)
  }
  function toggleAll(checked) {
    if (checked) batch.selectAll()
    else batch.clear()
  }
  function removeSelected() {
    const before = [...props.rows]
    const selected = new Set(batch.selectedKeys.value)
    const first = before.findIndex(row => selected.has(row.key))
    const fallback = before.slice(first + 1).find(row => !selected.has(row.key))
      ?? before.slice(0, Math.max(0, first)).reverse().find(row => !selected.has(row.key))
    if (!props.rotation.deleteMany([...selected])) return
    batch.exit()
    if (fallback) focusRow(fallback.key)
  }
  function removeStepRange(start, end) {
    props.rotation.deleteStepRange?.(start, end)
  }
  function deleteSegment(index) {
    props.rotation.deleteSegment?.(index)
  }
  function onEdit(action, row) {
    const fallback = props.rows[row.rowIndex + 1]?.key ?? props.rows[row.rowIndex - 1]?.key
    if (props.rotation.edit(action, row.key)) focusRow(markEdited(action === 'delete' ? fallback : row.key))
  }
  function sort() {
    if (!props.rotation.sortByTime()) return
    sortNotice.value = sortNoticeMessage(props.rotation.getSortMoved())
    if (focusedKey.value !== null) focusRow(focusedKey.value)
  }
  return { undo, redo, undoCopy, copyLoop, deleteSegment, removeStepRange, toggleAll, removeSelected, onEdit, sort }
}
