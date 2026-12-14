import assert from 'node:assert/strict'
import { effectScope, ref } from 'vue'
import test from 'node:test'
import { useAxisBatchSelection } from '../src/rotation/useAxisBatchSelection.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'

function selection(keys) {
  const rows = ref(keys.map((key, rowIndex) => ({ key, rowIndex })))
  const scope = effectScope()
  const batch = scope.run(() => useAxisBatchSelection(rows))
  return { rows, scope, batch }
}

test('批量选择支持进入、全选、反选、Shift 区间与退出清空', () => {
  const { batch, scope } = selection(['a', 'b', 'c', 'd', 'e'])
  batch.enter()
  batch.toggle('b', true)
  batch.toggle('d', true)
  batch.toggle('e', true, true)
  assert.deepEqual([...batch.selectedKeys.value], ['b', 'd', 'e'])
  batch.toggle('a', true)
  batch.toggle('c', true, true)
  assert.equal(batch.selectedCount.value, 5)
  assert.equal(batch.allSelected.value, true)
  batch.invert()
  assert.equal(batch.selectedCount.value, 0)
  batch.selectAll()
  assert.equal(batch.allSelected.value, true)
  batch.exit()
  assert.equal(batch.batchMode.value, false)
  assert.equal(batch.selectedCount.value, 0)
  scope.stop()
})

test('行键变化后自动剔除失效选择，Shift 锚点失效时退回单选', () => {
  const { rows, batch, scope } = selection(['a', 'b', 'c'])
  batch.toggle('a', true)
  batch.toggle('b', true)
  rows.value = [{ key: 'b', rowIndex: 0 }, { key: 'c', rowIndex: 1 }]
  assert.deepEqual([...batch.selectedKeys.value], ['b'])
  assert.equal(batch.lastSelectedKey.value, 'b')
  rows.value = [{ key: 'c', rowIndex: 0 }, { key: 'd', rowIndex: 1 }]
  assert.equal(batch.selectedCount.value, 0)
  batch.toggle('d', true, true)
  assert.deepEqual([...batch.selectedKeys.value], ['d'])
  scope.stop()
})

test('deleteMany 一次 replaceRows 提交并可撤回，label 为批量删除 N 步', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const before = structuredClone(team.current.value.input.rows)
  const selected = rotation.rows.value.slice(0, 3).map(row => row.key)
  assert.equal(rotation.deleteMany(selected), true)
  assert.equal(team.undoLabel.value, '批量删除 3 步')
  assert.equal(team.current.value.input.rows.length, before.length - 3)
  assert.equal(team.undo(), true)
  assert.deepEqual(team.current.value.input.rows, before)
  assert.equal(team.redo(), true)
  assert.equal(team.current.value.input.rows.length, before.length - 3)
  assert.equal(rotation.deleteMany(['missing-row']), false)
})
