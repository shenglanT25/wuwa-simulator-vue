import assert from 'node:assert/strict'
import test from 'node:test'
import { createTeamStore } from '../src/team/teamStore.js'
import { selectSummary } from '../src/engine/selectors.js'
import { analysisRange, groupBySecond, selectAnalysisEvents, selectBuffWindows } from '../src/analysis/axisAnalysis.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'

const damageOf = records => records.reduce((sum, record) => sum + record.damage, 0)
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`)

for (const preset of ['plan_jin', 'plan_zanfei']) {
  test(`${preset} 累计、构成、逐击和按秒共用伤害账本`, () => {
    const team = createTeamStore()
    assert.ok(team.selectPreset(preset), team.error.value)
    const { result, members } = team.current.value
    const names = new Map(members.map(member => [member.key, member.name]))
    const events = selectAnalysisEvents(result, names)
    const seconds = groupBySecond(events)
    assert.equal(result.cumulative.at(-1).cum, result.total)
    close(damageOf(selectSummary(result, members).shares), result.total)
    close(damageOf(events), result.total)
    close(damageOf(seconds), result.total)
    assert.deepEqual(seconds.flatMap(group => group.events), events)
    for (const event of events.filter(event => event.rowIndex !== null)) {
      const hit = selectRowBreakdown(result, event.rowIndex).hits[result.rows[event.rowIndex].hitIndexes.indexOf(event.hitIndex)]
      assert.equal(hit.dmg, event.damage)
    }
    if (preset === 'plan_jin') {
      assert.equal(result.effect, 0)
      const unlinked = events.filter(event => event.kind === 'hit' && event.rowIndex === null)
      assert.ok(unlinked.some(event => event.damage > 0 && result.hits[event.hitIndex].auto))
      const window = selectBuffWindows(result).find(buff => buff.id === 'shou_echo_atk')
      assert.equal(window.start, 0)
      assert.ok(events.some(event => event.buffIds.includes(window.id)))
    } else {
      assert.ok(result.effect > 0)
      const effects = events.filter(event => event.kind === 'effect')
      assert.ok(effects.every(event => event.rowIndex === null))
      close(damageOf(effects), result.effect)
    }
    assert.ok(analysisRange(result).end >= events.at(-1).t)
  })
}

test('空轴及稀疏秒段不会生成多余记录', () => {
  const team = createTeamStore()
  assert.ok(team.replaceRows([]), team.error.value)
  const { result } = team.current.value
  assert.equal(result.total, 0)
  assert.deepEqual(groupBySecond(selectAnalysisEvents(result, new Map())), [])
  assert.deepEqual(groupBySecond([{ t: -0.1, damage: 2 }, { t: 1000000, damage: 3 }]).map(group => group.second), [-1, 1000000])
})
