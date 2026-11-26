import assert from 'node:assert/strict'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { getPresetInput, getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'

const step = 34
const input = getPresetInput('plan_zanfei')
function run(draft, chain) {
  const rows = [...input.rows]
  rows[step] = parseRowOverrides(input, step, draft)
  return simulateAxis({ ...input, rows, loadout: { zan: { chain } } })
}

function readHit(result) {
  const row = selectRowBreakdown(result, step)
  assert.equal(row.blaze.length, 1)
  const [trace] = row.blaze
  return { trace, hit: row.hits.find(hit => hit.blaze === trace) }
}

test('赞菲光第 35 步的四组焰光读数与原版命中逐位对照', async t => {
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  assert.deepEqual([input.rows[step].chr, input.rows[step].skill], ['zan', 'z13'])
  for (const [draft, expected] of [
    [{}, [0, 0, 398, 40, 75]],
    [{ spend: '0' }, [0, 0, 0, 0, 115]],
    [{ res: '20' }, [20, 199, 0, 0, 115]],
    [{ res: '20', spend: '10' }, [20, 199, 99.5, 10, 105]],
  ]) {
    const result = run(draft, 0)
    const { trace, hit } = readHit(result)
    assert.equal(getRowSettings(input, step, result).resource.blaze, true)
    assert.deepEqual([trace.opening, trace.beforeEffects, trace.before], [110, 110, 115])
    assert.deepEqual(trace.conversions, [{ effect: '光噪效应', layers: 1, gained: 5 }])
    assert.deepEqual([trace.resourcePoints, trace.resourceMult, trace.spendMult, trace.before - trace.after, trace.after], expected)
    assert.equal(trace.afterRules, trace.after)
    const overrides = parseRowOverrides(input, step, draft)
    const original = JSON.parse(legacy.run(`(function () {
      applyPlan('plan_zanfei');
      const axis = currentAxis();
      Object.assign(axis[34], ${JSON.stringify(overrides)});
      return JSON.stringify(runSimulation(axis).hits);
    })()`))
    assert.deepEqual(result.hits.map(({ dmg, detail }) => [dmg, detail?.mult]), original.map(({ dmg, detail }) => [dmg, detail?.mult]))
    t.diagnostic(`第 35 步 ${JSON.stringify(draft)}：${hit.detail.mult}% / ${hit.dmg}`)
  }
})

test('回补与扣除分开，写倍率仍扣焰光，关闭光噪消除本击入账', () => {
  const read = (draft, chain = 0) => readHit(run(draft, chain)).trace
  const pre = { pre: '25', spend: '40' }
  const zero = read(pre)
  const six = read(pre, 6)
  assert.deepEqual([zero.afterManual, zero.before, zero.after, zero.afterRules, zero.spendMult], [25, 30, 0, 0, 298.5])
  assert.deepEqual([six.afterManual, six.before, six.after, six.afterRules, six.spendMult], [25, 30, 0, 70, 1498.5])
  const override = read({ res: '20', spend: '10', mult: '200' })
  assert.deepEqual([override.resourceMult, override.spendMult, override.overriddenSpendMult, override.after], [199, 0, 99.5, 105])
  const noConversion = read({ skipEffects: true })
  assert.deepEqual([noConversion.conversions, noConversion.before, noConversion.after], [[], 110, 70])
})
