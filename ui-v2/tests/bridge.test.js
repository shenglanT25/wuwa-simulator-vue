import assert from 'node:assert/strict'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'

async function original(id, change = '') {
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  return JSON.parse(legacy.run(`(() => {
    applyPlan(${JSON.stringify(id)});
    ${change}
    const raw = runSimulation(currentAxis());
    recalc();
    return JSON.stringify({rows: axisState, hits: LAST_RES.hits,
      direct: raw.cum, total: LAST_RES.cum, effect: LAST_RES.effTotal || 0,
      effectDetails: LAST_RES.effDetail, cumulative: LAST_RES.cumSeries});
  })()`))
}

function compare(actual, expected) {
  for (const key of ['total', 'direct', 'effect', 'effectDetails', 'cumulative']) {
    assert.deepEqual(actual[key], expected[key], key)
  }
  assert.ok(expected.hits.length > 0)
  assert.equal(actual.hits.length, expected.hits.length)
  expected.hits.forEach((hit, index) => assert.deepEqual(actual.hits[index], hit, `命中 ${index + 1}`))
  assert.equal(actual.rows.length, expected.rows.length)
  for (const [index, row] of actual.rows.entries()) {
    const indexes = expected.hits.flatMap((hit, i) => hit.rowIdx === index ? [i] : [])
    assert.deepEqual(row.hitIndexes, indexes, `轴行 ${index + 1} 命中归属`)
    assert.equal(row.direct, indexes.reduce((sum, i) => sum + expected.hits[i].dmg, 0), `轴行 ${index + 1} 直伤`)
  }
}

for (const [id, kpi] of [['plan_jin', 1089427], ['plan_zanfei', 2339258]]) {
  test(`${id} 的轴行伤害、命中、结算与总伤逐项等于原版`, async t => {
    const expected = await original(id)
    const input = getPresetInput(id)
    // 源预设采用稀疏行。原界面渲染时会补齐默认字段，数值比较守最终计算口径。
    assert.equal(input.rows.length, expected.rows.length)
    const actual = simulateAxis(JSON.stringify(input))
    compare(actual, expected)
    assert.equal(Math.round(actual.total), kpi)
    t.diagnostic(`${actual.rows.length} 输入行 / ${actual.hits.length} 命中 / ${actual.total}`)
  })
}

test('消费 JSON 轴行与暴击口径，修改只影响当次计算', async () => {
  const input = getPresetInput('plan_zanfei')
  const before = simulateAxis(input)
  const edited = { ...input, critMode: 'crit', rows: input.rows.slice(0, -1) }
  const expected = await original(input.presetId, 'axisState.pop(); CRIT_MODE = "crit";')
  compare(simulateAxis(edited), expected)
  assert.notEqual(expected.total, before.total)
  assert.deepEqual(simulateAxis(input), before)
})
