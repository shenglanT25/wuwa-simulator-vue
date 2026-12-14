import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'

// ★ wanderer-resources（2026-12-10）：【尘微之声】已是**引擎真资源**（上限 100、默认满值、旋音 −50）⇒
//   本试算账本改成读引擎真值（`opening`/`after`/`spent`/`gained` 全取引擎），不再有「从 0 起 / 自动补到 51」。
//   下面每条期望都是**引擎读数**，与 `resourceStateLedger` 的 `cw` 前/后值一一对应。
const input = getPresetInput('plan_zanfei')
const index = 17
const entry = (result, i) => result.resourceLedger.find(record => record.rowIndex === i)
const levels = r => [r.opening, r.adjustment, r.before, r.spent, r.after]

test('旋音只扣一次50点，飞轮和回声继承剩余，未知回复不冒充生成', () => {
  const result = simulateAxis(input)
  assert.deepEqual(input.rows.slice(index, index + 4).map(row => row.skill), ['e11', 'e12', 'a11', 'a12'])
  // 默认满值 100 → 旋音扣 50 → 50；e12/a11/a12 不扣（继承 50）
  assert.deepEqual(levels(entry(result, index)), [100, 0, 100, 50, 50])
  for (const i of [18, 19, 20]) assert.deepEqual(levels(entry(result, i)), [50, 0, 50, 0, 50])
  assert.equal(entry(result, 11).unknownGain, true)
  // 第二发旋音：上一发把资源扣到**恰好 50**，未「超过 50」⇒ 引擎按原文不扣（spent 0）
  assert.deepEqual(levels(entry(result, 35)), [50, 0, 50, 0, 50])
  assert.equal(getRowSettings(input, index, result).trackedResource.minimum, 51)
})

test('释放前手填只改展示口径，扣除与余量仍取引擎真值；下一行继承实际余量', () => {
  const baseline = simulateAxis(input)
  for (const [overrides, expected, sufficient, requested] of [
    // 手填「释放前 80」= 展示口径（引擎真值仍是 100 → 50）⇒ 按展示前后差算「实际扣 30」
    [{ before: 80 }, [100, -20, 80, 30, 50], true, 50],
    // 手填「消耗 10」已并入行资源覆盖（`resourceStateOverrides`）/轴行资源列 ⇒ 这里只记 requested，不改数字
    [{ spend: 10 }, [100, 0, 100, 50, 50], true, 10],
    [{ before: 80, spend: 10 }, [100, -20, 80, 30, 50], true, 10],
    [{ before: 0, spend: 50 }, [100, -100, 0, 0, 50], false, 50],
    [{ spend: 0 }, [100, 0, 100, 50, 50], true, 0],
    [{ before: null, spend: null }, [100, 0, 100, 50, 50], true, 50],
  ]) {
    const rows = [...input.rows]
    rows[index] = parseRowOverrides(input, index, { resourceOverrides: overrides })
    const result = simulateAxis(JSON.parse(JSON.stringify({ ...input, rows })))
    assert.deepEqual(levels(entry(result, index)), expected)
    assert.equal(entry(result, index).sufficient, sufficient)
    assert.equal(entry(result, index).requested, requested)
    assert.equal(entry(result, index + 1).opening, expected[4])
    assert.deepEqual(result.hits, baseline.hits)
  }
  assert.throws(() => parseRowOverrides(input, index, { resourceOverrides: { before: 101 } }), /整数/)
})

// ★ wanderer-resources（2026-12-10）：**同一份真值** —— 试算账本的「释放后」必须等于引擎资源台账
//   （`resourceStateLedger` 里 `漂泊者-衍射.cw` 的行后值）；轴行字段 `cw: 0` 也必须在两边同时生效。
test('试算账本与引擎资源台账逐行同一份真值（默认满值 / 轴行显式 0）', () => {
  const base = getPresetInput('plan_zanfei')
  const zeroed = { ...base, rows: base.rows.map((row, i) => (i === 6 ? { ...row, cw: 0 } : row)) }
  for (const [label, input, firstOpening] of [['默认满值', base, 100], ['轴行 cw=0', zeroed, 0]]) {
    const result = simulateAxis(input)
    const rover = result.resourceStateLedger.filter(record => record.chrName === '漂泊者-衍射')
    assert.ok(rover.length > 0, `${label}：资源台账里应有漂泊者-衍射行`)
    const rotor = rover[0].before['漂泊者-衍射']
    assert.equal(rotor.cw, firstOpening, `${label}：第一行起始值`)
    for (const record of result.resourceLedger) {
      const state = rover.find(item => item.rowIndex === record.rowIndex)
      assert.ok(state, `${label}：第 ${record.rowIndex} 行两边都要有记录`)
      assert.equal(record.after, state.after['漂泊者-衍射'].cw, `${label}：第 ${record.rowIndex} 行行后值`)
      assert.equal(record.opening, state.before['漂泊者-衍射'].cw, `${label}：第 ${record.rowIndex} 行行前值`)
    }
  }
})