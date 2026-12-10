import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { validateResourceRules } from '../src/rotation/resourceRules.js'

// ★ wanderer-resources（2026-12-10）：【尘微之声】已是引擎真资源（默认满值 100）⇒ 生成规则不再「从 0 攒」，
//   而是**写引擎真值**（`Mech.stateSet`，受上限夹取）。要考「攒条」曲线就把轴行字段 `cw` 钉成 0（显式 0 通道），
//   这与真用户在轴行填 0 完全同一条路。
const roverZero = (input) => {
  const rows = input.rows.map((row, i) => (i === 6 ? { ...row, cw: 0 } : row))
  return { ...input, rows }
}

test('确认生成规则按动作入账，继承至旋音，受上限约束', () => {
  const input = roverZero(getPresetInput('plan_zanfei'))
  const baseline = simulateAxis(input)
  const result = simulateAxis({ ...input, resourceRules: { a02: 40, a03: 40 } })
  const row = i => result.resourceLedger.find(x => x.rowIndex === i)
  assert.equal(row(11).gained, 40)
  assert.equal(row(13).after, 80)
  assert.deepEqual([row(17).opening, row(17).adjustment, row(17).after], [80, 0, 30])
  assert.deepEqual(result.hits, baseline.hits)
  const cap = simulateAxis({ ...input, resourceRules: { a02: 100, a03: 100 } })
  // 第一发 0 + 100 = 100（顶到上限）；第二发已满 ⇒ 实际入账 0
  assert.equal(cap.resourceLedger.find(x => x.rowIndex === 13).gained, 0)
  assert.throws(() => validateResourceRules({ e11: 10 }))
  assert.throws(() => validateResourceRules({ a02: 101 }))
})
test('全局规则跨预设切换和旧方案恢复，撤销后恢复未知', () => {
  const team = createTeamStore({ a02: 0 })
  team.selectPreset('plan_zanfei')
  assert.equal(team.current.value.result.resourceLedger.find(x => x.rowIndex === 11).unknownGain, false)
  assert.ok(team.applyResourceRules({ a02: 60 }))
  team.selectPreset('plan_jin')
  team.restoreInput(roverZero(getPresetInput('plan_zanfei')))
  assert.equal(team.current.value.result.resourceLedger.find(x => x.rowIndex === 11).gained, 60)
  assert.ok(team.applyResourceRules({}))
  assert.equal(team.current.value.result.resourceLedger.find(x => x.rowIndex === 11).unknownGain, true)
})