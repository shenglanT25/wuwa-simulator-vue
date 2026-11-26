import assert from 'node:assert/strict'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { getPresetInput, getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'

const index = 46
const ledgerOf = result => selectRowBreakdown(result, index).shaoguang
const levels = ({ accumulated, before, used, spent, after, gainedAfter }) =>
  [accumulated, before, used, spent, after, gainedAfter.map(({ add, pool }) => [add, pool])]

test('今折守第 47 步的韶光结算随手填重算，spend 为 0 仍由韶光扣除', async t => {
  const input = getPresetInput('plan_jin')
  assert.deepEqual([input.rows[index].chr, input.rows[index].skill], ['jin', 'e42'])
  const baseline = simulateAxis(input)
  const run = draft => {
    const rows = [...input.rows]
    rows[index] = parseRowOverrides(input, index, draft)
    return simulateAxis({ ...input, rows })
  }
  const resource = getRowSettings(input, index, baseline).resource
  assert.deepEqual([resource.shaoguang, resource.auto, resource.cap], [true, true, 50])
  const other = getPresetInput('plan_zanfei')
  const zan = other.rows.findIndex(row => row.chr === 'zan' && row.skill === 'z13')
  assert.equal(getRowSettings(other, zan, simulateAxis(other)).resource.shaoguang, false)

  const ignoredSpend = run({ spend: '0' })
  assert.deepEqual(ledgerOf(ignoredSpend), ledgerOf(baseline))
  assert.equal(ignoredSpend.rows[index].direct, baseline.rows[index].direct)
  assert.deepEqual(levels(ledgerOf(baseline)), [37, 37, 37, 37, 0, [[1, 1]]])
  const manual = run({ res: '20', spend: '0' })
  assert.equal(ledgerOf(manual).manual, true)
  assert.deepEqual(levels(ledgerOf(manual)), [37, 20, 20, 20, 0, [[1, 1]]])
  assert.deepEqual(ledgerOf(manual).sources, ledgerOf(baseline).sources)
  assert.notEqual(manual.rows[index].direct, baseline.rows[index].direct)
  assert.deepEqual(run({ res: '' }), baseline)
  t.diagnostic(`第 47 步直伤 ${baseline.rows[index].direct} → ${manual.rows[index].direct}`)
})

test('韶光来源按原版顺序对账，同刻来源只按命中自带轴行定位', async () => {
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  legacy.run("applyPlan('plan_jin')")
  const original = JSON.parse(legacy.run('JSON.stringify(runSimulation(currentAxis()))'))
  const result = simulateAxis(getPresetInput('plan_jin'))
  const { sources } = ledgerOf(result)
  const trace = original.resAuto.find(entry => entry.owner === '今汐').trace
  const firstSpend = trace.findIndex(entry => entry.kind === 'spend')
  const secondSpend = trace.findIndex((entry, i) => i > firstSpend && entry.kind === 'spend')
  assert.ok(firstSpend >= 0 && secondSpend > firstSpend)
  const names = new Map([['jin', '今汐'], ['zhe', '折枝'], ['shou', '守岸人']])
  const fields = ({ t, kind, elem, add, pool, skill, win }) => [t, kind, elem, add, pool, skill, win]
  assert.deepEqual(sources.map(entry => [...fields(entry), names.get(entry.chr)]),
    trace.slice(firstSpend + 1, secondSpend).filter(entry => entry.add > 0).map(entry => [...fields(entry), entry.by]))
  for (const source of sources) {
    assert.equal(source.rowIndex, original.hits[source.hitIndex].rowIdx ?? null)
    if (source.rowIndex !== null) assert.ok(result.rows[source.rowIndex].hitIndexes.includes(source.hitIndex))
  }
  const sameTime = sources.filter(source => source.t === 16.8)
  assert.deepEqual(sameTime.map(source => [source.chr, source.rowIndex]), [['zhe', null], ['zhe', null], ['shou', 28]])
})
