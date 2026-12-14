import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { isProxy, reactive } from 'vue'
import { clonePlain } from '../src/utils/clonePlain.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { editRow } from '../src/rotation/axisRowActions.js'
import { copyRowsInTimeRange, copySegmentRows } from '../src/rotation/rotationSegments.js'

function withoutNativeClone(run) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'structuredClone')
  Object.defineProperty(globalThis, 'structuredClone', {
    configurable: true,
    writable: true,
    value() { throw new Error("Failed to execute 'structuredClone' on 'Window': #<Object> could not be cloned.") },
  })
  try {
    return run()
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'structuredClone', descriptor)
    else delete globalThis.structuredClone
  }
}

const inputModes = [
  ['普通对象', value => value],
  ['Vue 响应式代理', value => reactive(value)],
]

const rowsFixture = mode => mode([
  { t: 0, chr: 'jin', skill: 'a1', buffStates: { buff: { enabled: true } } },
  { t: 1, chr: 'jin', event: 'damaged', target: { name: '怪A', hp: 100 } },
  { t: 3, chr: 'jin', skill: '进战' },
])

test('clonePlain 深拷贝 JSON 数据、剥离 Vue 代理且不调用原生 structuredClone', () => {
  withoutNativeClone(() => {
    const source = { rows: [{ t: 1, nested: { value: 2 } }], empty: null, enabled: true }
    for (const [, mode] of inputModes) {
      const input = mode(source)
      const copy = clonePlain(input)
      assert.deepEqual(copy, source)
      assert.equal(isProxy(copy), false)
      assert.notEqual(copy.rows, input.rows)
      assert.notEqual(copy.rows[0], input.rows[0])
      assert.notEqual(copy.rows[0].nested, input.rows[0].nested)
      copy.rows[0].nested.value = 99
      assert.equal(input.rows[0].nested.value, 2)
    }
  })
})

test('历史记录、撤回与重做兼容普通对象和 Vue 代理，且不调用原生 structuredClone', () => {
  withoutNativeClone(() => {
    for (const [name, mode] of inputModes) {
      const team = createTeamStore()
      const before = clonePlain(team.current.value.input)
      team.current.value = mode(team.current.value)
      assert.equal(isProxy(team.current.value.input), name.includes('代理'))
      const lastTime = Math.max(...before.rows.map(row => row.t))
      const rows = [...team.current.value.input.rows, { t: lastTime + 0.5, chr: 'jin', skill: 'a1' }]
      assert.equal(team.replaceRows(rows, '代理回归'), true, team.error.value)
      const after = clonePlain(team.current.value.input)
      assert.equal(after.rows.length, before.rows.length + 1)
      assert.equal(team.undo(), true, team.error.value)
      assert.deepEqual(team.current.value.input, before)
      assert.equal(team.redo(), true, team.error.value)
      assert.deepEqual(team.current.value.input, after)
      assert.equal(team.undoLabel.value, '代理回归')
    }
  })
})

test('复制行兼容普通对象和 Vue 代理，副本与源行嵌套数据隔离', () => {
  withoutNativeClone(() => {
    for (const [name, mode] of inputModes) {
      const source = rowsFixture(mode)
      const before = clonePlain(source)
      const keys = new Map(source.map((row, index) => [row, `row-${index}`]))
      let submitted = null
      const ok = editRow(source, 'copy', 'row-0', keys, row => keys.get(row), (rows, label) => {
        submitted = { rows, label }
        return true
      })
      assert.equal(ok, true, name)
      assert.equal(submitted.label, '复制第 1 步')
      assert.equal(submitted.rows.length, source.length + 1)
      assert.deepEqual(source, before)
      assert.notEqual(submitted.rows[1], source[0])
      assert.notEqual(submitted.rows[1].buffStates, source[0].buffStates)
      submitted.rows[1].buffStates.buff.enabled = false
      assert.equal(source[0].buffStates.buff.enabled, true)
    }
  })
})

test('按行复制兼容普通对象和 Vue 代理，两种复制入口均不调用原生 structuredClone', () => {
  withoutNativeClone(() => {
    for (const [name, mode] of inputModes) {
      const source = rowsFixture(mode)
      const before = clonePlain(source)
      const byStep = copySegmentRows(source, 1, 2, 2, 0.5)
      assert.deepEqual(byStep.map(row => row.t), [0, 1, 1.5, 2.5, 3], name)
      assert.deepEqual(source, before)
      const copiedStep = byStep.find(row => row.t === 1.5)
      assert.notEqual(copiedStep.buffStates, source[0].buffStates)
      const byTime = copyRowsInTimeRange(source, 0, 2, 2, 0.5, 10)
      assert.deepEqual(byTime.map(row => row.t), [0, 1, 3, 10, 11], name)
      assert.deepEqual(source, before)
      const copiedEvent = byTime.find(row => row.t === 11)
      assert.notEqual(copiedEvent.target, source[1].target)
    }
  })
})

test('生产模块不再引用原生 structuredClone', () => {
  for (const file of ['team/teamStore.js', 'rotation/axisRowActions.js', 'rotation/rotationSegments.js']) {
    const source = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')
    assert.doesNotMatch(source, /structuredClone/, file)
  }
})
