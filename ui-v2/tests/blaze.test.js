import assert from 'node:assert/strict'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { getPresetInput, getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'

const step = 34
const input = getPresetInput('plan_zanfei')
function edit(axis, index, draft) {
  return { ...axis, rows: axis.rows.map((row, i) => i === index ? parseRowOverrides(axis, i, draft) : row) }
}

function run(draft, chain, index = step) {
  return simulateAxis({ ...edit(input, index, draft), loadout: { zan: { chain } } })
}

function readHit(result, index = step) {
  const row = selectRowBreakdown(result, index)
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

test('全体赞妮动作可查实际焰光，生成受当时上限裁剪', () => {
  const original = run({}, 0)
  for (const [index, row] of input.rows.entries()) {
    if (row.chr !== 'zan') continue
    const { trace } = readHit(original, index)
    assert.ok(Number.isFinite(trace.remaining), `第 ${index + 1} 步 ${row.skill}`)
    const rule = getRowSettings(input, index, original).blazeRule
    assert.equal(rule.canSpend, ['z11', 'z12', 'z13'].includes(row.skill))
  }
  const gain = readHit(original, 23).trace
  assert.deepEqual([gain.cap, gain.beforeEffects, gain.conversions[0].gained, gain.actionGain, gain.remaining], [100, 20, 5, 10, 35])
  const clipped = readHit(run({ blazeBefore: 150 }, 0, 23), 23).trace
  assert.deepEqual([clipped.appliedBefore, clipped.conversions[0].gained, clipped.actionGain, clipped.remaining], [100, 0, 0, 100])
  const release = readHit(run({ blazeBefore: 0 }, 6, 30), 30).trace
  assert.deepEqual([release.cap, release.appliedBefore, release.actionGain, release.refill, release.remaining], [100, 0, 50, 15, 70])
  const afterRelease = readHit(run({ blazeBefore: 150, spend: 99 }, 0, 31), 31).trace
  assert.deepEqual([afterRelease.cap, afterRelease.appliedBefore, afterRelease.spent, afterRelease.remaining], [150, 150, 40, 110])
})

test('重斩前两式手填实扣只改变焰光，后续终夜伤害随余额重算', t => {
  const baseline = run({}, 0)
  for (const index of [31, 33]) {
    const result = run({ blazeBefore: '10', spend: '40' }, 0, index)
    const { trace, hit } = readHit(result, index)
    assert.equal(hit.dmg, readHit(baseline, index).hit.dmg)
    assert.deepEqual([trace.manualBefore, trace.before, trace.spent, trace.spendMult, trace.remaining], [10, 15, 15, 0, 0])
    const downstream = readHit(result)
    const auto = readHit(baseline)
    assert.equal(downstream.trace.spent, index === 31 ? 10 : 5)
    assert.equal(downstream.hit.mult, 397.63 + downstream.trace.spent * 9.95)
    assert.ok(downstream.hit.dmg < auto.hit.dmg)
    t.diagnostic(`第 ${index + 1} 步 ${hit.sid} 实扣 15，后续第 35 步直伤 ${auto.hit.dmg} → ${downstream.hit.dmg}`)
  }
})

test('池和实扣独立复原，资源列只加倍率，六链回补传入下一次终夜', () => {
  const manual = edit(input, step, { pre: 25, blazeBefore: '0', spend: '0', res: '20' })
  const persisted = JSON.parse(JSON.stringify(manual))
  const runChain = (axis, chain) => simulateAxis({ ...axis, loadout: { zan: { chain } } })
  const zero = readHit(runChain(persisted, 0)).trace
  const six = runChain(persisted, 6)
  const sixTrace = readHit(six).trace
  assert.deepEqual([zero.afterManual, zero.manualBefore, zero.before, zero.spent, zero.resourceMult, zero.remaining], [25, 0, 5, 0, 199, 5])
  assert.deepEqual([sixTrace.spent, sixTrace.resourceMult, sixTrace.spendMult, sixTrace.refill, sixTrace.remaining], [0, 199, 0, 65, 70])
  const next = readHit(six, 38)
  assert.deepEqual([next.trace.opening, next.trace.spent, next.trace.refill, next.trace.spendMult], [70, 40, 0, 1998])
  assert.ok(next.hit.dmg > readHit(runChain(persisted, 0), 38).hit.dmg)
  const autoSpend = readHit(runChain(edit(persisted, step, { spend: null }), 0)).trace
  assert.deepEqual([autoSpend.manualBefore, autoSpend.spent, autoSpend.requestedSpend], [0, 0, null])
  const autoPool = readHit(runChain(edit(persisted, step, { blazeBefore: null }), 0)).trace
  assert.deepEqual([autoPool.manualBefore, autoPool.before, autoPool.requestedSpend], [null, 30, 0])
  const restored = edit(persisted, step, { blazeBefore: null, spend: null, res: 0, pre: 0 })
  assert.deepEqual(runChain(restored, 0), runChain(input, 0))
})

test('手填释放前焰光拒绝空白、负数、非整数及超过 150 点', () => {
  for (const blazeBefore of ['', ' ', '-1', '0.5', '151', 'Infinity']) {
    assert.throws(() => parseRowOverrides(input, step, { blazeBefore }), /0 至 150/)
  }
  assert.throws(() => parseRowOverrides(input, 0, { blazeBefore: 1 }), /不支持手填焰光/)
})
