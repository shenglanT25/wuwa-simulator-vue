import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createTeamStore } from '../src/team/teamStore.js'
import { getPresetInput, getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { selectDamageRows, selectRowResourceDeltas } from '../src/engine/selectors.js'
import { componentServer } from './helpers/componentHost.js'

const step = 34

test('轴行资源变化只报告真实增减，并区分自动/手动', () => {
  const input = getPresetInput('plan_zanfei')
  const result = simulateAxis(input)
  const rows = selectDamageRows(result, input.rows)
  const auto = rows[step].resourceDeltas.find(item => item.key === 'yan')
  assert.ok(auto)
  assert.equal(auto.direction, 'consume')
  assert.equal(auto.mode, 'auto')
  assert.equal(auto.badge, '自动减 -40')
  assert.equal(auto.before, 150)
  assert.equal(auto.after, 110)
  const manualInput = { ...input, rows: input.rows.map((row, index) => index === step ? { ...row, spend: 10 } : row) }
  const manual = selectRowResourceDeltas(simulateAxis(manualInput), step, manualInput.rows[step]).find(item => item.key === 'yan')
  assert.equal(manual.mode, 'manual')
  assert.equal(manual.badge, '手动减 -10')
  const noSpendInput = { ...input, rows: input.rows.map((row, index) => index === step ? { ...row, spend: 0 } : row) }
  const noSpend = selectRowResourceDeltas(simulateAxis(noSpendInput), step, noSpendInput.rows[step])
  assert.equal(noSpend.some(item => item.key === 'yan'), false)
})

test('资源摘要显示实际倍率、上下文与前后变化，无变化时显示空状态', async t => {
  const server = await componentServer(t)
  const { default: RowResourceSummary } = await server.ssrLoadModule('/src/rotation/RowResourceSummary.vue.test-client.js')
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const { result, input, members } = team.current.value
  const settings = getRowSettings(input, step, result)
  const row = input.rows[step]
  const hits = result.rows[step].hitIndexes.map(index => result.hits[index])
  const deltas = selectRowResourceDeltas(result, step, row)
  const html = await renderToString(createSSRApp(RowResourceSummary, { row, settings, hits, deltas, skillName: '重斩·终夜伤害', editable: true }, { default: () => h('button', '调整资源') }))
  assert.match(html, /技能库倍率/)
  assert.match(html, /397.63%/)
  assert.match(html, /795.63%/)
  assert.match(html, /自动减 -40/)
  assert.match(html, /150\.0/)
  assert.match(html, /110\.0/)
  assert.match(html, /调整资源/)
  const empty = await renderToString(createSSRApp(RowResourceSummary, { row, settings, hits: [], deltas: [], skillName: '重斩·终夜伤害' }))
  assert.match(empty, /本行没有资源生成或消耗/)
  assert.doesNotMatch(empty, /自动减|手动减/)
  assert.ok(members.length === 3)
})
