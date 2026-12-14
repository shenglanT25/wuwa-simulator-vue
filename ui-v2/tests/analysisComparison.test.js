import assert from 'node:assert/strict'
import test from 'node:test'
import { reactive } from 'vue'
import { getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { applyAnalysisProfile, comparisonMetrics, makeAxisOverlay, profileOf, scanAxisProfiles } from '../src/analysis/analysisComparison.js'
import { comparisonCurve, createComparisonJobs } from '../src/analysis/analysisComparisonJobs.js'
import { useAnalysisCompare } from '../src/analysis/useAnalysisCompare.js'

test('链阶配置副本不改原输入，保留别名配装字段并同步主卡链数', () => {
  const input = getPresetInput('plan_jin')
  const members = getTeamView(input)
  const main = members[0]
  const before = JSON.stringify(input)
  const aliasInput = { ...input, loadout: { ...(input.loadout ?? {}), [main.key]: { ...(input.loadout?.[main.key] ?? {}), set: 'keep' } } }
  const profile = profileOf(aliasInput, members)
  profile[main.key] = { chain: 6, weapon: 5 }
  const next = applyAnalysisProfile(aliasInput, members, profile)
  assert.equal(JSON.stringify(aliasInput), JSON.stringify({ ...input, loadout: aliasInput.loadout }))
  assert.equal(next.loadout[main.key].set, 'keep')
  assert.equal(next.loadout[main.key].chain, 6)
  assert.equal(next.loadout[main.key].weapon, 5)
  if (next.cardChain) assert.equal(next.cardChain.value, 6)
  assert.equal(JSON.stringify(input), before)
  assert.notEqual(simulateAxis(next).total, simulateAxis(input).total)
})

test('35 档链阶扫描走真实引擎，返回 35 条有限指标并保留原配置基准', async () => {
  const input = getPresetInput('plan_jin')
  const members = getTeamView(input)
  const base = { input, members, result: simulateAxis(input) }
  const profile = profileOf(input, members)
  const role = members[0].key
  const paths = scanAxisProfiles(profile, role)
  assert.equal(paths.length, 35)
  const jobs = createComparisonJobs({ frame: async () => {} })
  const rows = await jobs.run(paths.map((config, index) => {
    const axis = makeAxisOverlay({ key: 'scan', name: '扫描', input }, members, config)
    return { ...axis, key: `scan:${index}`, sourceKey: 'draft:current', member: { chain: config[role].chain, weapon: config[role].weapon } }
  }), { detail: false })
  assert.equal(rows.length, 35)
  assert.equal(rows.filter(row => row.error).length, 0)
  assert.ok(rows.every(row => Number.isFinite(row.metrics.total) && Number.isFinite(row.metrics.practicalDps)))
  assert.equal(rows.find(row => row.member.chain === profile[role].chain && row.member.weapon === profile[role].weapon).metrics.total, base.result.total)
  assert.ok(rows.some(row => row.member.chain === 6 && row.member.weapon === 5 && row.metrics.total !== base.result.total))
  assert.ok(rows.every(row => Array.isArray(row.curve.points)))
  const metrics = comparisonMetrics(base)
  assert.equal(metrics.total, base.result.total)
  assert.ok(Number.isFinite(metrics.practicalDps))
})

test('对比组合器支持叠加、扫描、点选变体和加入叠图', async () => {
  const input = getPresetInput('plan_jin')
  const base = { input, members: getTeamView(input), result: simulateAxis(input), name: '当前草稿' }
  const props = reactive({ currentKey: 'draft:current', current: base, draftVersion: 1, active: true,
    sources: [{ key: 'draft:current', name: '当前草稿', source: 'draft', group: '当前草稿' }],
    snapshotFor: async key => key === 'draft:current' ? base : null })
  const compare = useAnalysisCompare(props)
  assert.equal(compare.overlays.value.length, 1)
  await compare.runOverlay()
  assert.equal(compare.overlayRows.value.length, 1)
  assert.equal(compare.overlayRows.value[0].metrics.total, base.result.total)
  await compare.runScan()
  assert.equal(compare.scan.value.rows.length, 35)
  const row = compare.scan.value.rows.find(item => item.member.chain === 1 && item.member.weapon === 1)
  compare.selectScanCell(1, 1)
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.ok(compare.scanDetail.value)
  assert.equal(compare.scanDetail.value.result.total, row.metrics.total)
  compare.addScanToOverlay(row)
  assert.equal(compare.overlays.value.length, 2)
  compare.removeOverlay(compare.overlays.value[1].key)
  assert.equal(compare.overlays.value.length, 1)
  compare.cancel()
})

test('方案叠图曲线保留每条轴末点与累计总额', () => {
  const input = getPresetInput('plan_zanfei')
  const result = simulateAxis(input)
  const curve = comparisonCurve({ input, result, members: getTeamView(input), name: '赞菲' })
  assert.equal(curve.points.at(-1).cum, result.total)
  assert.equal(curve.duration > 0, true)
})
