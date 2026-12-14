import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { boot } from '../../_scripts/回归探针.mjs'
import { createTeamStore } from '../src/team/teamStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { selectTarget, targetDraft, targetPatch } from '../src/calculation/targetSettings.js'

test('单目标选怪、手填、清除与工作区恢复走现有结算；资料空值不串用上一只', async t => {
  const team = createTeamStore()
  const { catalog } = team
  const initial = team.current.value
  assert.equal(initial.input.target, undefined)
  assert.deepEqual(initial.result.mon, { max: null, hp: null, dead: false })
  const legacyDraft = targetDraft(initial.input.target, initial.result.calculationSettings.axisInputs, catalog)
  assert.ok(team.applyCalculationSettings(targetPatch(legacyDraft)), team.error.value)
  // ★ B5c：统一资源模型运行时默认开启，结果里多一段**只读诊断**（resourceModelRuntime）。
  //   本条比的是结算本身（伤害/命中/资源账），诊断不是结算：显式提交轴级输入会让
  //   `unknown.provided` 从 false 变 true（B3 口径：显式 0 与未提供必须可区分），这不是漂移。
  const stripRuntime = value => { const copy = { ...value }; delete copy.resourceModelRuntime; return copy }
  assert.deepEqual(stripRuntime(team.current.value.result), stripRuntime(initial.result), '提交旧方案的默认目标不得改变结算')
  assert.equal(team.current.value.result.total, initial.result.total, '总伤必须逐位相同')
  assert.deepEqual(team.current.value.result.hits.map(hit => hit.dmg), initial.result.hits.map(hit => hit.dmg), '逐击必须逐位相同')
  const memory = new Map()
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
  const plans = createPlanStore(team, () => storage)
  plans.saveAs('单目标验证')

  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  const reference = JSON.parse(legacy.run('JSON.stringify(monRowOf("320000280"))'))
  const monster = selectTarget(reference.id, catalog)
  assert.equal(monster.name, '浮灵偶')
  assert.equal(monster.tier, '巨浪级')
  assert.equal(monster.hp, '')
  const listed = targetPatch(monster)
  assert.deepEqual(listed.axisInputs, { harmCost: 3, targetTier: 0 })
  assert.equal(listed.target.level, reference.level)
  assert.equal(listed.target.defense, reference.防御)
  assert.deepEqual(listed.target.resist, reference.resist)
  assert.ok(team.applyCalculationSettings(listed), team.error.value)
  assert.equal(team.current.value.result.mon.max, null, '选怪不自动采用资料血量')

  const custom = { ...selectTarget('custom', catalog), name: '试算目标', tier: '海啸级', tierGate: 1, cost: 1,
    level: 120, hp: 5000, defense: 2100, resist: { 衍射: 40 } }
  const applied = targetPatch(custom)
  assert.deepEqual(applied.axisInputs, { harmCost: 1, targetTier: 1 })
  assert.ok(team.applyCalculationSettings(applied), team.error.value)
  const actual = team.current.value.result
  const expected = JSON.parse(legacy.run(`applyPlan(${JSON.stringify(initial.input.presetId)});
    Object.assign(TARGET_CFG, { level: 120, hp: 5000, defense: 2100 }); TARGET_CFG.resist.衍射 = 40;
    AxisIn.set('harmCost', 1); AxisIn.set('targetTier', 1);
    JSON.stringify(runSimulation(currentAxis()))`))
  assert.deepEqual(actual.mon, { max: expected.mon.max, hp: expected.mon.hp, dead: expected.mon.dead })
  assert.deepEqual(actual.mon, { max: 5000, hp: 0, dead: true })
  assert.equal(actual.total, expected.cum + (expected.effTotal || 0))
  assert.deepEqual(actual.hits.map(hit => hit.dmg), expected.hits.map(hit => hit.dmg))
  const firstDamage = initial.result.hits.findIndex(hit => hit.dmg > 0)
  assert.ok(firstDamage >= 0)
  assert.notEqual(actual.hits[firstDamage].dmg, initial.result.hits[firstDamage].dmg)
  t.diagnostic(`自建目标 ${actual.mon.max} → ${actual.mon.hp} HP，与原版逐击一致`)

  const restored = createTeamStore()
  createPlanStore(restored, () => storage)
  assert.deepEqual(restored.current.value, team.current.value)
  const { input, result } = restored.current.value
  assert.equal(targetDraft(input.target, result.calculationSettings.axisInputs, catalog).source, 'custom')

  const missing = selectTarget('310001030', catalog)
  assert.equal(missing.name, '玉冥蛇')
  assert.equal(missing.level, '')
  assert.equal(missing.defense, '')
  assert.deepEqual(missing.resist, {})
  assert.ok(team.applyCalculationSettings(targetPatch(missing)), team.error.value)
  const unknown = team.current.value.input.target
  for (const key of ['level', 'defense', 'resist']) assert.equal(Object.hasOwn(unknown, key), false)
  assert.equal(unknown.hp, null)
  const beforeResetAxisInputs = team.current.value.input.axisInputs
  assert.ok(team.applyCalculationSettings({ replaceTarget: true }))
  assert.equal(team.current.value.input.target, undefined)
  assert.deepEqual(team.current.value.input.axisInputs, beforeResetAxisInputs, '恢复默认目标不得吞掉未提交的轴级输入')
  assert.ok(team.applyCalculationSettings({ axisInputs: initial.result.calculationSettings.axisInputs }))
  // ★ B5c：同 §20 —— 轴级输入被显式补齐后 `unknown.provided` 由 false 转 true（照实记录"用户填过"），
  //   结算（伤害/命中/资源账）必须逐位相同；诊断块不参与这次比较。
  assert.deepEqual(stripRuntime(team.current.value.result), stripRuntime(initial.result))
  assert.equal(team.current.value.result.total, initial.result.total)
  assert.deepEqual(team.current.value.result.hits.map(hit => hit.dmg), initial.result.hits.map(hit => hit.dmg))
})

test('实际目标表单把怪物、自建、Cost 和危险等级分开，轴级区不重复这些输入', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  })
  t.after(() => server.close())
  const { default: Settings } = await server.ssrLoadModule('/src/calculation/CalculationSettings.vue')
  const team = createTeamStore()
  const html = await renderToString(createSSRApp(Settings, { snapshot: team.current.value, catalog: team.catalog }))
  assert.match(html.slice(0, 700), /<select value=""><option value="">原单目标口径<\/option>/)
  assert.match(html, /<option value="custom">自建目标<\/option>/)
  assert.match(html, /浮灵偶 · 3C · 巨浪级/)
  assert.match(html, /<label[^>]*>Cost\s*<select/)
  assert.match(html, /<label[^>]*>危险等级\s*<select/)
  assert.match(html, /血量（留空不限制）/)
  assert.doesNotMatch(html, /name="axis:(?:harmCost|targetTier)"/)
})
