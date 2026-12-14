import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { axisHistoryKeyHandler } from '../src/rotation/useAxisHistoryShortcuts.js'

const presetCard = readFileSync(new URL('../../_scripts/baseline/rotations/plan_jin.json', import.meta.url), 'utf8')

test('轴向历史最多保留 50 步，撤回与重做恢复完整 input 快照', () => {
  const team = createTeamStore()
  const initialLength = team.current.value.input.rows.length
  for (let index = 0; index < 55; index++) {
    const rows = [...team.current.value.input.rows, { t: 100 + index, chr: 'jin', skill: 'a1' }]
    assert.equal(team.replaceRows(rows, `step ${index}`), true, team.error.value)
  }
  assert.equal(team.undoLabel.value, 'step 54')
  for (let index = 0; index < 50; index++) assert.equal(team.undo(), true)
  assert.equal(team.canUndo.value, false)
  assert.equal(team.current.value.input.rows.length, initialLength + 5)
  assert.equal(team.canRedo.value, true)
  assert.equal(team.redoLabel.value, 'step 5')
  for (let index = 0; index < 3; index++) assert.equal(team.redo(), true)
  assert.equal(team.undoLabel.value, 'step 7')
  assert.equal(team.current.value.input.rows.length, initialLength + 8)
})

test('增删改行、移动、复制、插入、排序、按行复制、时间轴与批量删除都记录明确 label', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const run = (label, action) => {
    team.clearHistory()
    assert.equal(team.canUndo.value, false)
    action()
    assert.equal(team.canUndo.value, true)
    if (label instanceof RegExp) assert.match(team.undoLabel.value, label)
    else assert.equal(team.undoLabel.value, label)
  }
  const nextStep = team.current.value.input.rows.length + 1
  run(`追加第 ${nextStep} 步`, () => assert.equal(rotation.appendSkill('jin', 'a1'), true))
  let first = rotation.rows.value[0]
  run('修改第 1 步', () => assert.equal(rotation.updateRow(first.key, 't', first.t + 0.01), true))
  run('复制第 1 步', () => assert.equal(rotation.edit('copy', first.key), true))
  const second = rotation.rows.value[1]
  run('下移第 2 步', () => assert.equal(rotation.edit('down', second.key), true))
  run(/上移第 \d+ 步/, () => assert.equal(rotation.edit('up', second.key), true))
  run('插入第 2 步', () => assert.ok(rotation.insertAfter(first.key, true)))
  run('按时间排序', () => assert.equal(rotation.sortByTime(), true))
  run('复制第 1–2 步', () => assert.equal(rotation.copySegment(1, 2, 2, 0.1), true))
  run('时间轴设置', () => assert.equal(team.applyAxisTiming({ ...team.current.value.input.axisTiming }), true))
  run('批量删除 1 步', () => assert.equal(rotation.deleteMany([rotation.rows.value[0].key]), true))
  run('删除第 1 步', () => assert.equal(rotation.edit('delete', rotation.rows.value[0].key), true))
})

test('循环复制一次原子提交，撤一次同时恢复行与时间轴', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const before = structuredClone(team.current.value.input)
  const timing = { ...before.axisTiming, loop: { start: 0, end: 1 }, copies: 3, gap: 0.2 }
  const result = rotation.copyLoop(timing)
  assert.equal(result.ok, true, result.error)
  assert.equal(result.addedRows, before.rows.filter(row => row.t >= 0 && row.t < 1).length * 2)
  assert.equal(team.current.value.input.axisTiming.loopSegments.length, 2)
  assert.equal(team.undoLabel.value, '循环复制')
  assert.notDeepEqual(team.current.value.input.rows, before.rows)
  assert.equal(team.undo(), true)
  assert.deepEqual(team.current.value.input.rows, before.rows)
  assert.deepEqual(team.current.value.input.axisTiming, before.axisTiming)
  assert.equal(team.canUndo.value, false)
  assert.equal(team.redo(), true)
  assert.equal(team.undoLabel.value, '循环复制')
})

test('失败操作不改变当前状态也不入栈', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  assert.equal(team.replaceRows(team.current.value.input.rows, '基线'), true)
  const before = team.current.value
  const label = team.undoLabel.value
  assert.equal(rotation.copyLoop({ ...team.current.value.input.axisTiming, loop: { start: 2, end: 2 }, copies: 2 }).ok, false)
  assert.equal(rotation.copyLoop({ ...team.current.value.input.axisTiming, loop: { start: 0, end: 1 }, copies: 51 }).ok, false)
  assert.equal(rotation.edit('delete', 'missing-row'), false)
  assert.equal(team.replaceRows([{ t: 0, chr: '__missing__', skill: 'a1' }], '失败修改'), false)
  assert.equal(team.current.value, before)
  assert.equal(team.undoLabel.value, label)
  assert.equal(team.canUndo.value, true)
})

test('切换预设、恢复或导入方案、换角色会清空历史；失败导入保留历史', () => {
  const team = createTeamStore()
  assert.equal(team.replaceRows(team.current.value.input.rows, '编辑'), true)
  assert.equal(team.selectPreset(team.catalog.presets[1].id), true)
  assert.equal(team.canUndo.value, false)
  assert.equal(team.replaceRows(team.current.value.input.rows, '编辑'), true)
  assert.equal(team.restoreInput(structuredClone(team.current.value.input)), true)
  assert.equal(team.canUndo.value, false)
  assert.equal(team.replaceRows(team.current.value.input.rows, '编辑'), true)
  assert.equal(team.importCard(presetCard), true)
  assert.equal(team.canUndo.value, false)
  assert.equal(team.replaceRows(team.current.value.input.rows, '编辑'), true)
  assert.equal(team.importCard('{bad json'), false)
  assert.equal(team.canUndo.value, true)
  const replacement = team.catalog.characters.find(character => !team.current.value.members.some(member => member.key === character.key))
  assert.ok(replacement)
  team.changeCharacter('main', replacement.key)
  assert.equal(team.canUndo.value, false)
  assert.equal(team.canRedo.value, false)
})

test('快捷键仅在非输入焦点撤回/重做，输入框保留原生文本撤销', () => {
  const team = createTeamStore()
  team.replaceRows(team.current.value.input.rows, '编辑')
  let undone = 0, redone = 0
  const history = { undo: () => { undone++; return true }, redo: () => { redone++; return true } }
  const event = (key, target = {}, shiftKey = false) => ({ key, ctrlKey: true, shiftKey, target, defaultPrevented: false, prevented: false, preventDefault() { this.prevented = true } })
  const input = event('z', { tagName: 'INPUT' })
  assert.equal(axisHistoryKeyHandler(history, input), false)
  assert.equal(undone, 0)
  assert.equal(input.prevented, false)
  const undo = event('z')
  assert.equal(axisHistoryKeyHandler(history, undo), true)
  assert.equal(undone, 1)
  const redoY = event('y')
  assert.equal(axisHistoryKeyHandler(history, redoY), true)
  const redoShift = event('Z', {}, true)
  assert.equal(axisHistoryKeyHandler(history, redoShift), true)
  assert.equal(redone, 2)
  // 复制（Ctrl+C）与不带 Ctrl 的按键不属于轴向历史，必须原样放行、不调用 preventDefault。
  const copy = event('c')
  assert.equal(axisHistoryKeyHandler(history, copy), false)
  assert.equal(copy.prevented, false)
  const copyShift = event('C', {}, true)
  assert.equal(axisHistoryKeyHandler(history, copyShift), false)
  assert.equal(copyShift.prevented, false)
  const plainZ = { ...event('z'), ctrlKey: false }
  assert.equal(axisHistoryKeyHandler(history, plainZ), false)
  assert.equal(plainZ.prevented, false)
})
