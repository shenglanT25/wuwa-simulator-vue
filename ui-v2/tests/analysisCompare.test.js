import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { effectScope, reactive } from 'vue'
import { createTeamStore } from '../src/team/teamStore.js'
import { ANALYSIS_METRICS } from '../src/analysis/analysisComparison.js'
import { useAnalysisCompare } from '../src/analysis/useAnalysisCompare.js'

test('对比 composable 暴露指标契约并初始化当前方案', () => {
  const team = createTeamStore()
  assert.ok(team.selectPreset('plan_jin'), team.error.value)
  const current = team.current.value
  const source = { key: 'draft:current', name: '当前草稿', source: 'draft', input: current.input }
  const props = reactive({ sources: [source], current, currentKey: 'draft:current', draftVersion: 0,
    active: true, snapshotFor: async () => current })
  const scope = effectScope()
  const compare = scope.run(() => useAnalysisCompare(props))
  assert.deepEqual(compare.metrics, ANALYSIS_METRICS)
  assert.deepEqual(compare.sources.value.map(item => item.key), ['draft:current'])
  assert.equal(compare.overlays.value.length, 1)
  assert.equal(compare.baselineKey.value, 'draft:current')
  assert.equal(compare.cellDelta(0, 1), null)
  scope.stop()
  const template = readFileSync(new URL('../src/analysis/AnalysisCompare.vue', import.meta.url), 'utf8')
  assert.match(template, /comparisonSeries/)
  assert.match(template, /addSource/)
  assert.match(template, /cellDelta/)
})
