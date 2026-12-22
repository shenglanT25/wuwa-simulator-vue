import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createTeamStore } from '../src/team/teamStore.js'
import { selectBuffCoverage, selectDamageLane, selectResourceSeries, selectTimelineHits } from '../src/analysis/axisDashboard.js'
import { componentServer } from './helpers/componentHost.js'
import { selectAnalysisLedger } from '../src/analysis/analysisLedger.js'
import { analysisBuffLanes, analysisBuffReadStepKeys, analysisBuffRows, analysisEatenBuffKeys, selectAnalysisBuffs } from '../src/analysis/analysisBuffs.js'
import { timelineDamageLane, timelineStepLanes } from '../src/analysis/analysisTimeline.js'

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} != ${expected}`)

test('时间线命中筛选保留直伤/协同与角色范围', () => {
  const team = createTeamStore()
  assert.ok(team.selectPreset('plan_zanfei'), team.error.value)
  const { result, members } = team.current.value
  const all = selectTimelineHits(result, { start: 0, end: 30, members })
  assert.equal(all.length, result.hits.filter(hit => hit.t <= 30).length)
  const direct = selectTimelineHits(result, { start: 0, end: 30, members, damage: 'direct' })
  const auto = selectTimelineHits(result, { start: 0, end: 30, members, damage: 'auto' })
  assert.equal(direct.length + auto.length, all.length)
  assert.ok(direct.every(hit => !hit.auto) && auto.every(hit => hit.auto))
  const zan = selectTimelineHits(result, { start: 0, end: 30, members, character: 'zan' })
  assert.ok(zan.length > 0 && zan.every(hit => hit.chr === 'zan'))
})

test('按秒伤害泳道与逐击泳道共用同一份命中账本', () => {
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const { result, members } = team.current.value
  const options = { start: 0, end: 30, members }
  const lane = selectDamageLane(result, { ...options, mode: 'sec' })
  const hits = selectTimelineHits(result, options)
  close(lane.items.reduce((sum, item) => sum + item.total, 0), hits.reduce((sum, hit) => sum + hit.damage, 0))
  assert.equal(lane.items.reduce((sum, item) => sum + item.items.length, 0), hits.length)
  assert.ok(lane.items.every(item => item.byCharacter.every(part => part.damage >= 0)))
  const single = selectDamageLane(result, { ...options, mode: 'hit' })
  assert.deepEqual(single.items.map(hit => hit.hitIndex), hits.map(hit => hit.hitIndex))
})

test('资源层数曲线只读取真实 zf 快照并限制在当前范围', () => {
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const { result } = team.current.value
  const series = selectResourceSeries(result, { start: 1, end: 20 })
  const expected = result.hits.filter(hit => hit.zf && hit.t >= 1 && hit.t <= 20)
  assert.deepEqual(series.map(point => point.t), expected.map(hit => hit.t))
  assert.ok(series.every(point => Number.isFinite(point.yan) && Number.isFinite(point.embers)))
})

test('Buff 覆盖率按号位分道，归属筛选与触发来源不改变原始窗口', () => {
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const { result, members } = team.current.value
  const lanes = selectBuffCoverage(result, { start: 0, end: 30, members, owner: 'all', group: 'role' })
  assert.ok(lanes.some(lane => lane.id === 'main'))
  assert.ok(lanes.every(lane => lane.rowCount >= 1 && lane.items.length > 0))
  assert.ok(lanes.flatMap(lane => lane.items).every(item => item.start >= 0 && item.end <= 30))
  const selectedBuffs = selectAnalysisBuffs(result, selectAnalysisLedger(team.current.value), members)
  const compact = analysisBuffLanes(selectedBuffs.windows, { start: 0, end: 30 }, 'role')
  assert.ok(compact.length && compact.every(lane => lane.tracks.length === 1))
  const buffRows = analysisBuffRows(selectedBuffs.windows, { start: 0, end: 30 })
  assert.ok(buffRows.length && buffRows.every(row => row.categoryLabel && row.label && row.bars.length))
  assert.ok(buffRows.every(row => row.bars.every(bar => bar.left >= 0 && bar.right <= 30)))
  const ledger = selectAnalysisLedger(team.current.value)
  const step = ledger.steps.find(item => item.related.some(record => record.hit))
  const eaten = analysisEatenBuffKeys(selectedBuffs, ledger, step)
  assert.ok(eaten.size > 0, '至少一个轴步应高亮实际吃到的 Buff')
  assert.ok([...eaten].every(key => selectedBuffs.byKey.has(key)))
  const readWindow = selectedBuffs.windows.find(item => item.reads.length)
  assert.ok(readWindow, '应存在带实际读取记录的 Buff 窗口')
  const readSteps = analysisBuffReadStepKeys(selectedBuffs, ledger, { ...readWindow, kind: 'window' })
  assert.ok(readSteps.size > 0 && [...readSteps].every(key => ledger.steps.some(stepItem => stepItem.key === key)))
  const main = selectBuffCoverage(result, { start: 0, end: 30, members, owner: 'main', group: 'role' })
  assert.ok(main.every(lane => lane.id === 'main'))
  const byBuff = selectBuffCoverage(result, { start: 0, end: 30, members, owner: 'all', group: 'buff' })
  assert.equal(byBuff.length, 1)
  assert.ok(byBuff[0].items.every((item, index) => item.lane === index))
  assert.ok(byBuff[0].items.some(item => item.triggerKind === 'skill'))
  assert.ok(byBuff[0].items.some(item => item.triggerKind === 'passive'))
})

test('Buff 覆盖率只保留当前配队角色的触发窗口', () => {
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const snapshot = team.current.value
  const ledger = selectAnalysisLedger(snapshot)
  const first = snapshot.result.buffWindowHistory[0]
  const history = [...snapshot.result.buffWindowHistory,
    { ...first, id: 'other_character_buff', name: '外部角色·测试增益', sourceChr: '外部角色', sourceChrKey: '外部角色', instanceId: 'other#1' }]
  const projected = selectAnalysisBuffs({ ...snapshot.result, buffWindowHistory: history }, ledger, snapshot.members, {})
  assert.ok(projected.windows.every(item => item.buffId !== 'other_character_buff'))
})

test('覆盖率组件渲染伤害点、Buff 色带与可读提示，不暴露内部键', async t => {
  const server = await componentServer(t)
  const { default: BuffCoverageStrip } = await server.ssrLoadModule('/src/analysis/BuffCoverageStrip.vue.test-client.js')
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const { result, members } = team.current.value
  const range = { start: 0, end: 30 }
  const ledger = selectAnalysisLedger(team.current.value)
  const damageLane = timelineDamageLane(ledger.records, range, 'sec', 'all')
  const buffLanes = analysisBuffLanes(selectAnalysisBuffs(result, ledger, members).windows, range, 'role')
  const stepLanes = timelineStepLanes(ledger.steps, range)
  const html = await renderToString(createSSRApp(BuffCoverageStrip, { damageLane, buffLanes, stepLanes, range, members }))
  assert.match(html, /Buff 覆盖率/)
  assert.match(html, /damage-point/)
  assert.match(html, /buff-span/)
  assert.match(html, /第 1 步/)
  assert.match(html, /触发时刻/)
  assert.doesNotMatch(html, /sourceRowIdx|buffId|triggerKind/)
})
