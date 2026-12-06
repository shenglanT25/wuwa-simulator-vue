import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { captureDashboardReturn, findReturnHit, restoreDashboardReturn } from '../src/analysis/dashboardNavigation.js'
import { createTeamStore } from '../src/team/teamStore.js'

const state = {
  tab: 'buffs', rangeStart: 1.5, rangeEnd: 8, character: 'zan', topLimit: 20,
  buffQuery: 'shou', selectedBuff: 'buff:zan', scrollTop: 360,
}
const hit = { key: 'hit-12', rowIndex: 3, hitIndex: 12, damage: 1234 }

test('命中定位保存页签、时间、角色、Top、Buff 与滚动状态', () => {
  const saved = captureDashboardReturn(state, hit, 'hits', 360)
  assert.deepEqual(saved, { ...state, tab: 'hits', scrollTop: 360, hit })
  assert.deepEqual(restoreDashboardReturn(saved), saved)
  assert.notEqual(saved.hit, hit)
})

test('时间线、Buff 与普通命中事件不创建返回上下文', () => {
  assert.equal(captureDashboardReturn(state, hit, null, 360), null)
  assert.equal(captureDashboardReturn(state, hit, 'timeline', 360), null)
  assert.equal(captureDashboardReturn(state, hit, 'buffs', 360), null)
  assert.equal(captureDashboardReturn(state, { ...hit, rowIndex: null }, 'hits', 360), null)
  assert.equal(captureDashboardReturn(state, { ...hit, hitIndex: undefined }, 'hits', 360), null)
})

test('返回始终恢复命中页签，并保留原筛选和滚动位置', () => {
  const saved = captureDashboardReturn(state, hit, 'hits', 360)
  saved.tab = 'overview'
  const restored = restoreDashboardReturn(saved)
  assert.equal(restored.tab, 'hits')
  assert.equal(restored.rangeStart, 1.5)
  assert.equal(restored.rangeEnd, 8)
  assert.equal(restored.character, 'zan')
  assert.equal(restored.topLimit, 20)
  assert.equal(restored.buffQuery, 'shou')
  assert.equal(restored.selectedBuff, 'buff:zan')
  assert.equal(restored.scrollTop, 360)
  assert.equal(restoreDashboardReturn(null), null)
})

test('返回优先找回同一 Top 命中，重排后按身份回落，再按原轴行定位', () => {
  const saved = captureDashboardReturn(state, hit, 'hits', 360)
  assert.deepEqual(findReturnHit(saved, [{ key: 'hit-9', hitIndex: 9 }, hit]), hit)
  assert.deepEqual(findReturnHit(saved, [{ key: 'hit-12', hitIndex: 99 }, { ...hit, hitIndex: 88 }]), { key: 'hit-12', hitIndex: 99 })
  assert.deepEqual(findReturnHit(saved, [{ key: 'hit-9', hitIndex: 9 }]), { rowIndex: 3, hitIndex: 12 })
  assert.equal(findReturnHit(restoreDashboardReturn({ ...saved, hit: null }), [hit]), null)
})

test('输出轴分析与输出轴接线只在命中路径保存返回状态，关闭检查器不清返回标记', () => {
  const dashboard = readFileSync(new URL('../src/analysis/AxisDashboard.vue', import.meta.url), 'utf8')
  const rotation = readFileSync(new URL('../src/rotation/RotationView.vue', import.meta.url), 'utf8')
  const app = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.match(dashboard, /@click="inspect\(hit, 'hits'\)"/)
  assert.match(dashboard, /defineExpose\(\{ saveInspectionState, restoreInspectionState \}\)/)
  assert.match(rotation, /v-if="dashboardReturnVisible"[^>]*>返回输出轴分析/)
  assert.match(rotation, /function openRow\(row, hitIndex = null, fromDashboard = false\)/)
  assert.match(rotation, /async function inspectHit\(rowIndex, hitIndex, fromDashboard = false\)/)
  assert.match(rotation, /dashboardReturnVisible\.value = fromDashboard/)
  assert.match(rotation, /@closed="inspectedKey = selectedHit = selectedFollowUp = selectedFollowUpKind = selectedUnknown = null"/)
  assert.doesNotMatch(rotation, /@closed="[^"]*dashboardReturnVisible/)
  assert.match(rotation, /@jump="\(rowIndex, hitIndex\) => inspectHit\(rowIndex, hitIndex, false\)"/)
  assert.match(app, /event\.source === 'hits' \? dashboardView\.value\?\.saveInspectionState/)
  assert.match(app, /@inspect="event => rotationView\?\.inspectHit\(event\.rowIndex, event\.hitIndex, false\)"/)
  assert.match(app, /watch\(schemeVersion/)
  assert.match(app, /@return-to-dashboard="returnToDashboard"/)
})

test('方案切换增加代次，普通轴编辑不增加代次', () => {
  const team = createTeamStore()
  const version = team.schemeVersion.value
  assert.equal(team.replaceRows(team.current.value.input.rows), true)
  assert.equal(team.schemeVersion.value, version)
  assert.equal(team.selectPreset('plan_zanfei'), true)
  assert.equal(team.schemeVersion.value, version + 1)
  assert.equal(team.restoreInput(team.current.value.input), true)
  assert.equal(team.schemeVersion.value, version + 2)
})
