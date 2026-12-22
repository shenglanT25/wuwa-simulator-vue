import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { selectSummary } from '../src/engine/selectors.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { selectBuffUsage, selectDamageBySecond, selectDashboardKpis, selectEffectSummary, selectTopHits } from '../src/analysis/axisDashboard.js'

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} != ${expected}`)
const sum = (rows, pick) => rows.reduce((total, row) => total + pick(row), 0)

for (const preset of ['plan_jin', 'plan_zanfei']) {
  test(`${preset} 输出轴分析 KPI 与当前总览共用同一份结果`, () => {
    const team = createTeamStore()
    assert.ok(team.selectPreset(preset), team.error.value)
    const { result, members } = team.current.value
    const kpis = selectDashboardKpis(result, members)
    const summary = selectSummary(result, members)
    assert.equal(kpis.total, result.total)
    assert.equal(kpis.direct, result.direct)
    assert.equal(kpis.effect, result.effect)
    assert.equal(kpis.duration, result.duration)
    assert.equal(kpis.dps, summary.dps)
    assert.deepEqual(kpis.shares, summary.shares)
    assert.equal(kpis.hitCount, result.hits.length)
    assert.equal(kpis.stepCount, result.rows.length)
    assert.deepEqual(kpis.missing, [])
  })

  test(`${preset} 每秒伤害、Top 命中、Buff 与效应汇总不重算`, () => {
    const team = createTeamStore()
    assert.ok(team.selectPreset(preset), team.error.value)
    const { result, members } = team.current.value
    const seconds = selectDamageBySecond(result, { members })
    close(sum(seconds, second => second.total), result.total)
    close(sum(seconds, second => second.direct), result.direct)
    close(sum(seconds, second => second.effect), result.effect)
    assert.ok(seconds.every(second => second.byCharacter.every(part => part.damage >= 0)))
    const top = selectTopHits(result, { members, limit: 20 })
    assert.equal(top.length, Math.min(20, result.hits.length))
    assert.ok(top.every((hit, index) => index === 0 || top[index - 1].damage >= hit.damage))
    assert.ok(top.every(hit => hit.rowIndex === null || result.rows[hit.rowIndex].hitIndexes.includes(hit.hitIndex)))
    const buffs = selectBuffUsage(result, { members })
    assert.ok(buffs.every(group => group.triggerCount === group.windows.length && group.totalDuration >= 0))
    assert.ok(buffs.every(group => group.associatedHits.every(hit => hit.t >= group.windows[0].start && hit.t <= group.windows[0].end)))
    const effects = selectEffectSummary(result, { members })
    close(effects.total, result.effect)
    assert.equal(effects.items.reduce((count, item) => count + item.count, 0), result.effectDetails.length)
  })
}

test('时间范围和角色筛选只投影现有命中与效应账本', () => {
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const { result, members } = team.current.value
  const range = { start: 1, end: 3, members }
  const seconds = selectDamageBySecond(result, range)
  assert.ok(seconds.every(second => second.end > range.start && second.start < range.end))
  const expected = result.hits.filter(hit => hit.t >= range.start && hit.t <= range.end).reduce((total, hit) => total + hit.dmg, 0)
  close(sum(seconds, second => second.direct), expected)
  const zanHits = selectTopHits(result, { members, character: 'zan', limit: 20 })
  assert.ok(zanHits.length > 0 && zanHits.every(hit => hit.chr === 'zan'))
  const zanSeconds = selectDamageBySecond(result, { members, character: 'zan' })
  const expectedZan = result.hits.filter(hit => hit.chr === 'zan').reduce((total, hit) => total + hit.dmg, 0)
  close(sum(zanSeconds, second => second.direct), expectedZan)
})

test('Buff 统计保留窗口、触发次数、持续时间和关联命中身份', () => {
  const team = createTeamStore()
  team.selectPreset('plan_jin')
  const { result, members } = team.current.value
  const groups = selectBuffUsage(result, { members, query: 'shou' })
  assert.ok(groups.length > 0)
  for (const group of groups) {
    assert.ok(group.windows.length > 0)
    assert.equal(group.triggerCount, group.windows.length)
    assert.ok(group.totalDuration > 0)
    for (const hit of group.associatedHits) {
      assert.ok(result.hits[hit.hitIndex].buffIds.includes(group.id))
      assert.ok(group.windows.some(window => hit.t >= window.start && hit.t <= window.end))
    }
  }
})

test('效应汇总保留类型、伤害、出现时间并接入 effectOwners 来源', () => {
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const { result, members } = team.current.value
  const summary = selectEffectSummary(result, { members })
  assert.equal(summary.items.length, 1)
  assert.equal(summary.items[0].name, '光噪效应')
  assert.equal(summary.items[0].count, result.effectDetails.length)
  assert.equal(summary.items[0].firstT, Math.min(...result.effectDetails.map(effect => effect.t)))
  assert.equal(summary.items[0].lastT, Math.max(...result.effectDetails.map(effect => effect.t)))
  assert.equal(summary.unattributedCount, 0)
  assert.ok(summary.items[0].details.every(item => item.owner))
})

test('缺失字段明确标记未知，不生成近似 KPI 或空记录', () => {
  const result = { total: null, direct: undefined, effect: 0, duration: undefined, hits: [], rows: [], buffs: [], effectDetails: [], cumulative: [] }
  const kpis = selectDashboardKpis(result, [])
  assert.equal(kpis.total, null)
  assert.equal(kpis.dps, null)
  assert.ok(kpis.missing.includes('total') && kpis.missing.includes('duration') && kpis.missing.includes('dps'))
  assert.deepEqual(selectDamageBySecond(result), [])
  assert.deepEqual(selectTopHits(result), [])
  assert.deepEqual(selectBuffUsage(result), [])
  assert.deepEqual(selectEffectSummary(result).items, [])
})

test('独立分析页将累计曲线、时间线、命中和 Buff 浏览接入同一只读视图', () => {
  const source = readFileSync(new URL('../src/analysis/AxisDashboard.vue', import.meta.url), 'utf8')
  const timeline = readFileSync(new URL('../src/analysis/AxisAnalysis.vue', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../src/analysis/axisDashboard.css', import.meta.url), 'utf8')
  assert.match(source, /<main[^>]*aria-labelledby="dashboard-title"/)
  assert.match(timeline, /<CumulativeChart/)
  assert.match(source, /<AnalysisEvents/)
  assert.match(source, /<BuffWindows/)
  assert.match(source, /<AnalysisCompare/)
  assert.match(source, /:snapshot-for="snapshotFor"/)
  assert.match(source, /role="tablist"/)
  assert.doesNotMatch(source, /<dialog|simulateAxis/)
  assert.match(css, /@media \(max-width: 720px\)/)
  assert.match(css, /\.analysis-table-scroll[^}]*overflow-x: auto/)
})
