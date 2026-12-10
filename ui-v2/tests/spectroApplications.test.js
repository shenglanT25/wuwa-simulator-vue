import assert from 'node:assert/strict'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { getPresetInput, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'

// ★ multiplier-pool-resources（2026-12-10）：【焰光】默认满值 100 ⇒ 「转化每层 +5」会被上限吃掉
//   （本文件断言 `blazeGained: 5`）。与 blaze.test.js 同一口径：焰光起始值显式订 0（轴行字段 `yg`）。
const preset = (() => {
  const p = getPresetInput('plan_zanfei')
  const index = p.rows.findIndex(row => row.chr === 'zan')
  return { ...p, rows: p.rows.map((row, i) => i === index ? { ...row, yg: 0 } : row) }
})()
const applications = (result, rowIndex) => selectRowBreakdown(result, rowIndex).spectroApplications

test('同刻菲比 e11 独占光噪附加与转化，关闭本行附加后只移除本行记录', async t => {
  assert.equal(preset.rows[0].t, preset.rows[1].t)
  assert.deepEqual([preset.rows[1].chr, preset.rows[1].skill], ['fei', 'e11'])
  const original = await boot()
  assert.deepEqual(original.errs, [])
  original.run("applyPlan('plan_zanfei')")
  const baseline = simulateAxis(preset)
  const legacy = JSON.parse(original.run('JSON.stringify(runSimulation(currentAxis()))'))
  assert.deepEqual(baseline.effectDetails, legacy.effDetail)
  assert.deepEqual(applications(baseline, 0), [])
  const events = applications(baseline, 1)
  assert.equal(events.length, 1)
  const [event] = events
  const originalConversion = legacy.effDetail.find(detail => detail.convert)
  assert.equal(originalConversion.dmg.toFixed(2), '484.51')
  assert.deepEqual(event, {
    rowIndex: 1, effect: '光噪效应', before: 0, afterApply: 1,
    conversion: {
      layers: originalConversion.stacks, damage: originalConversion.dmg, afterClear: 0,
      // ★ default-full-resources（2026-12-10）：赞妮【烈阳余烬】默认满值 60 ⇒ 账本「60 → 60（+1 被上限吃掉）」。
      // ★ resource-anomaly-consumption（2026-12-11）：Wu 拍「已知生成按实际消耗」⇒ 余烬 `init` 回 0，
      //   账本回到「0 → 1」；焰光本文件已显式 yg=0（`blazeGained: 5` 不变）。
      zani: { emberBefore: 0, ember: 1, blazeGained: 5 },
    },
  })
  const firstHit = selectRowBreakdown(baseline, 1).hits[0]
  assert.equal(firstHit.targetState['光噪效应'].stacks, 0)
  assert.equal(firstHit.zf.embers, event.conversion.zani.ember)
  assert.equal(firstHit.zf.yan, event.conversion.zani.blazeGained)
  const rows = [...preset.rows]
  rows[1] = parseRowOverrides(preset, 1, { skipEffects: true })
  const disabled = simulateAxis({ ...preset, rows })
  assert.deepEqual(applications(disabled, 0), [])
  assert.deepEqual(applications(disabled, 1), [])
  assert.equal(disabled.rows[1].direct, baseline.rows[1].direct)
  assert.ok(disabled.spectroApplications.length > 0, '后续真实附加仍有归属')
  t.diagnostic(`第 2 步直伤 ${baseline.rows[1].direct}，即时结算 ${event.conversion.damage}`)
})

test('同一角色、技能、时刻重复出现时，各次附加仍使用执行事件的轴行号', () => {
  const rows = [preset.rows[0], preset.rows[1], { ...preset.rows[1] }]
  const result = simulateAxis({ ...preset, rows })
  assert.deepEqual(result.spectroApplications.map(event => event.rowIndex), [1, 2])
  assert.deepEqual(applications(result, 1), [{ rowIndex: 1, effect: '光噪效应', before: 0, afterApply: 1 }])
  assert.deepEqual(applications(result, 2), [{ rowIndex: 2, effect: '光噪效应', before: 1, afterApply: 2 }])
})
