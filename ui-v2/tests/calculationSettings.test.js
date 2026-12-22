import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { openEngine } from '../../_scripts/baseline/core.mjs'
import { createPlanStore } from '../src/plans/planStore.js'
import { createTeamStore } from '../src/team/teamStore.js'

function compare(actual, expected) {
  assert.equal(actual.total, expected.cum + (expected.effTotal || 0))
  assert.deepEqual(actual.hits.map(hit => [hit.rowIdx, hit.dmg, hit.buffIds]),
    expected.hits.map(hit => [hit.rowIdx, hit.dmg, hit.buffIds]))
}

function reportChange(t, before, after) {
  const changes = after.rows.flatMap((row, i) => {
    const delta = row.direct - before.rows[i].direct
    return delta ? [[i + 1, row.skill, delta]] : []
  })
  assert.ok(changes.length)
  t.diagnostic(`${before.total} → ${after.total}，${changes.length} 行直伤变化，首行 ${JSON.stringify(changes[0])}`)
}

test('目标抗性和防御、暴击口径逐项匹配原版，保存后可恢复', async t => {
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_jin'), true, team.error.value)
  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  createPlanStore(team, () => storage).saveAs('计算口径')
  const baseline = team.current.value.result
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  for (const [settings, run] of [
    [{ target: { defenseUp: 25, resist: { 衍射: 40 } } }, 'TARGET_CFG.defenseUp = 25; TARGET_CFG.resist.衍射 = 40;'],
    [{ critMode: 'crit', replaceTarget: true, monsters: null }, 'CRIT_MODE = "crit";'],
  ]) {
    assert.ok(team.applyCalculationSettings(settings), team.error.value)
    const expected = JSON.parse(legacy.run(`applyPlan('plan_jin'); TARGET_CFG = targetDefaults(); CRIT_MODE = 'expect'; ${run}
      JSON.stringify(runSimulation(currentAxis()))`))
    compare(team.current.value.result, expected)
    reportChange(t, baseline, team.current.value.result)
  }
  const restored = createTeamStore()
  createPlanStore(restored, () => storage)
  assert.deepEqual(restored.current.value, team.current.value)
  assert.ok(team.applyCalculationSettings({ replaceTarget: true, monsters: null, critMode: 'expect' }))
  assert.deepEqual(team.current.value.result, baseline)
})

function loadCard(team, file) {
  const raw = readFileSync(new URL(`../../_scripts/baseline/rotations/${encodeURIComponent(file)}`, import.meta.url), 'utf8')
  assert.ok(team.importCard(raw), team.error.value)
  return JSON.parse(raw)
}

async function originalCard(card) {
  const engine = await openEngine()
  engine.installPanels(card.panels.filter(p => p.specFrom !== 'echoConfig').map(p => p.spec))
  for (const panel of card.panels.filter(p => p.specFrom === 'echoConfig')) engine.useEchoConfig(panel.chr)
  engine.setChain(card.key, card.chain)
  return engine
}

//  ★ parallel/dodge-consumers（2026-12-12）：本用例的**载体**从丹瑾换到吟霖 —— 丹瑾【绯光】的条件门
//    已从「轴行条件列手填 `闪避反击=1`」改成真 `dodgeSuccess` 窗口（`resGate:{res:"djDodge",min:1}`），
//    `闪避反击` 成了 `_deprecated` 死术语（C711 守）⇒ 再拿它当「全轴条件」的载体就测不到任何变化。
//    换成交互语义完全同形的活术语：吟霖 `缚罪标记`（`yl_pass_focus_dmg` 的 `cond:{缚罪标记:>=1}`）。
//    判据一字未改（全轴条件复用原版合并 / 原卡行覆盖优先 / 清空后回落基线）。
test('角色卡全轴条件复用原版合并，原卡行覆盖仍优先', async t => {
  const team = createTeamStore()
  const card = loadCard(team, '吟霖.ylFocusOff@c0.json')
  const baseline = team.current.value.result
  const engine = await originalCard(card)
  assert.ok(team.applyCalculationSettings({ conditions: { 缚罪标记: 1 } }), team.error.value)
  const { input, result } = team.current.value
  const run = rows => JSON.parse(engine.run(`COND_GLOBAL = { 缚罪标记: 1 }; axisState = ${JSON.stringify(rows)};
    JSON.stringify(runSimulation(axisState.map((row, i) => ({ ...row, _rowIdx: i, cond: currentAxis()[i].cond }))))`))
  compare(result, run(input.rows))
  reportChange(t, baseline, result)
  assert.ok(team.replaceRows(input.rows.map(row => ({ ...row, cond: { 缚罪标记: 0 } }))))
  compare(team.current.value.result, run(team.current.value.input.rows))
  assert.equal(team.current.value.result.total, baseline.total)
})

test('轴级选项对拍露帕目标阶级，非法选项保留上次快照', async t => {
  const team = createTeamStore()
  const card = loadCard(team, '露帕.json')
  const before = team.current.value
  assert.ok(team.applyCalculationSettings({ axisInputs: { targetTier: 0 } }), team.error.value)
  const after = team.current.value
  const engine = await originalCard(card)
  const expected = JSON.parse(engine.run(`AxisIn.set('targetTier', 0); JSON.stringify(runSimulation(${JSON.stringify(
    after.input.rows.map((row, _rowIdx) => ({ ...row, _rowIdx }))
  )}))`))
  compare(after.result, expected)
  reportChange(t, before.result, after.result)
  assert.equal(after.result.calculationSettings.axisInputs.targetTier, 0)
  assert.equal(team.applyCalculationSettings({ axisInputs: { targetTier: 9 } }), false)
  assert.equal(team.current.value, after)
})
