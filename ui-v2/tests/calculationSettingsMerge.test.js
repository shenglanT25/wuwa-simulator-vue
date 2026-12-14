import assert from 'node:assert/strict'
import test from 'node:test'
import { simulateAxis } from '../src/engine/bridge.js'
import { createTeamStore } from '../src/team/teamStore.js'

const plain = value => JSON.parse(JSON.stringify(value))

function activeSettings(team) {
  const axisInputs = structuredClone(team.current.value.result.calculationSettings.axisInputs)
  return {
    target: {
      monId: null, name: '指定目标', hp: 123456, level: 90, defense: 100,
      defenseUp: 25, dmgReduction: 10, resist: { 衍射: 40 }, cost: 4, tier: '怒涛级',
    },
    monsters: [{ name: 'A', hp: 5000 }, { name: 'B', hp: 1000000000 }],
    monMode: 1,
    conditions: { 自身生命: 1 },
    critMode: 'crit',
    axisInputs,
  }
}

test('局部轴级写回逐位保留目标、队列、条件与暴击口径，并可撤销/重做', t => {
  const team = createTeamStore()
  const baseline = team.current.value
  assert.equal(team.applyCalculationSettings(activeSettings(team)), true, team.error.value)
  const before = team.current.value
  assert.notEqual(before.result.total, baseline.result.total, '完整口径必须确实改变数字')

  const axisInputs = { ...before.result.calculationSettings.axisInputs, ssXwFfx: 200 }
  assert.equal(Object.hasOwn(axisInputs, 'ssXwFfx'), true, '穗穗轴级输入必须存在')
  const expected = simulateAxis({ ...before.input, axisInputs })
  assert.equal(team.applyCalculationSettings({ axisInputs }), true, team.error.value)
  const after = team.current.value
  for (const key of ['target', 'monsters', 'monMode', 'conditions', 'critMode']) {
    assert.deepEqual(after.input[key], before.input[key], `${key} 必须逐位保留`)
  }
  assert.deepEqual(after.input.axisInputs, axisInputs)
  assert.deepEqual(plain(after.result), plain(expected), '结果只能来自本次 axisInputs 组替换')
  assert.equal(team.undoLabel.value, '修改计算口径')
  assert.equal(team.undo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(before), 'undo 恢复完整口径快照')
  assert.equal(team.redo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(after), 'redo 重做局部轴级写回')
  t.diagnostic(`局部写回总伤 ${before.result.total} → ${after.result.total}；目标/队列/条件/暴击均逐位保留`)

  team.clearHistory()
  const stable = team.current.value
  assert.equal(team.applyCalculationSettings({ axisInputs: { targetTier: 9 } }), false)
  assert.equal(team.current.value, stable, '失败提交不得改变当前快照')
  assert.equal(team.canUndo.value, false, '失败提交不得入撤销栈')
})

test('无参数不吞组；恢复默认只清目标与队列，其他显式组保留', () => {
  const team = createTeamStore()
  assert.equal(team.applyCalculationSettings(activeSettings(team)), true, team.error.value)
  const before = team.current.value
  team.clearHistory()
  assert.equal(team.applyCalculationSettings(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(before), '未提交任何组时必须原样继承')

  team.clearHistory()
  assert.equal(team.applyCalculationSettings({ replaceTarget: true, monsters: null }), true, team.error.value)
  const reset = team.current.value
  assert.equal(reset.input.target, undefined)
  assert.equal(reset.input.monsters, undefined)
  assert.equal(reset.input.monMode, undefined)
  assert.deepEqual(reset.input.conditions, before.input.conditions)
  assert.equal(reset.input.critMode, before.input.critMode)
  assert.deepEqual(reset.input.axisInputs, before.input.axisInputs)
  assert.equal(team.undo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(before), '恢复默认可撤回到完整口径')
  assert.equal(team.redo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(reset), '恢复默认可重做')
})

test('配装与声骸配装成功提交进入同一撤销/重做栈，失败不入栈', t => {
  const team = createTeamStore()
  const baseline = team.current.value
  const key = baseline.members[0].key
  const chain = baseline.members[0].chain
  const nextChain = chain === 6 ? 5 : chain + 1
  assert.equal(team.changeLoadout(key, 'chain', nextChain), true, team.error.value)
  const loadoutChanged = team.current.value
  assert.equal(loadoutChanged.input.loadout[key].chain, nextChain)
  assert.equal(team.undoLabel.value, '修改配装')
  assert.equal(team.undo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(baseline), 'undo 恢复配装前快照')
  assert.equal(team.redo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(loadoutChanged), 'redo 重做配装修改')

  team.clearHistory()
  const beforeEcho = team.current.value
  const draft = structuredClone(beforeEcho.members[0].echo)
  const star = team.catalog.echo.stars.find(option => option.cost === draft.slots[0].star)
  const nextMain = star.mains.map(main => main.k).find(main => main !== draft.slots[0].main)
  assert.ok(nextMain, '必须能找到不同的合法主词条')
  draft.slots[0].main = nextMain
  assert.equal(team.applyEchoLoadout(key, draft), true, team.error.value)
  const echoChanged = team.current.value
  assert.equal(echoChanged.input.loadout[key].slots[0].main, nextMain)
  assert.equal(team.undoLabel.value, '修改配装')
  assert.equal(team.undo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(beforeEcho), 'undo 恢复声骸配装前快照')
  assert.equal(team.redo(), true, team.error.value)
  assert.deepEqual(plain(team.current.value), plain(echoChanged), 'redo 重做声骸配装修改')
  t.diagnostic(`配装 chain ${chain} → ${nextChain}；声骸首槽主词条改为 ${nextMain}；两类提交均可 undo/redo`)

  team.clearHistory()
  const stable = team.current.value
  assert.equal(team.applyEchoLoadout('__missing__', null), false)
  assert.equal(team.current.value, stable, '失败声骸提交不得改变当前快照')
  assert.equal(team.canUndo.value, false, '失败声骸提交不得入撤销栈')
})
