import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'

const input = getPresetInput('plan_zanfei')
const index = 17
const entry = (result, i) => result.resourceLedger.find(record => record.rowIndex === i)
const levels = r => [r.opening, r.adjustment, r.before, r.spent, r.after]

test('旋音只扣一次50点，飞轮和回声继承剩余，未知回复不冒充生成', () => {
  const result = simulateAxis(input)
  assert.deepEqual(input.rows.slice(index, index + 4).map(row => row.skill), ['e11', 'e12', 'a11', 'a12'])
  assert.deepEqual(levels(entry(result, index)), [0, 51, 51, 50, 1])
  for (const i of [18, 19, 20]) assert.deepEqual(levels(entry(result, i)), [1, 0, 1, 0, 1])
  assert.equal(entry(result, 11).unknownGain, true)
  assert.deepEqual(levels(entry(result, 35)), [1, 50, 51, 50, 1])
  assert.equal(getRowSettings(input, index, result).trackedResource.minimum, 51)
})

test('释放前和消耗各自独立，手填0有效，后续继承实际余量', () => {
  const baseline = simulateAxis(input)
  for (const [overrides, expected, sufficient] of [
    [{ before: 80 }, [0, 80, 80, 50, 30], true],
    [{ spend: 10 }, [0, 51, 51, 10, 41], true],
    [{ before: 80, spend: 10 }, [0, 80, 80, 10, 70], true],
    [{ before: 0, spend: 50 }, [0, 0, 0, 0, 0], false],
    [{ spend: 0 }, [0, 51, 51, 0, 51], true],
    [{ before: null, spend: null }, [0, 51, 51, 50, 1], true],
  ]) {
    const rows = [...input.rows]
    rows[index] = parseRowOverrides(input, index, { resourceOverrides: overrides })
    const result = simulateAxis(JSON.parse(JSON.stringify({ ...input, rows })))
    assert.deepEqual(levels(entry(result, index)), expected)
    assert.equal(entry(result, index).sufficient, sufficient)
    assert.equal(entry(result, index + 1).opening, expected[4])
    assert.deepEqual(result.hits, baseline.hits)
  }
  assert.throws(() => parseRowOverrides(input, index, { resourceOverrides: { before: 101 } }), /整数/)
})
