import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { getCatalog, getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { selectPresetOptions } from '../src/engine/selectors.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { readPlan, readWorkspace, storageKey } from '../src/plans/planFile.js'
import { shouldUseRemoteWorkspace } from '../src/plans/remoteScope.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

function memory() {
  const values = new Map()
  return {
    values,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}
function textOf(node) { return (node?.text ?? '') + (node?.children ?? []).map(textOf).join('') }

test('UI 轴库只展示已核验/待核验三类元数据，旧预设仍可按 id 回放', () => {
  const catalog = getCatalog()
  assert.equal(catalog.presets.length, 3)
  assert.deepEqual(catalog.presets.map(item => [item.id, item.name, item.category]), [
    ['plan_zanfei_50s_ref', '01赞菲光-冒烟轴-粗校', 'verified'],
    ['plan_jin_60s_ref', '01今折守-双喷轴', 'verified'],
    ['plan_feiluosui_pending', '01绯洛穗-冒烟', 'pending'],
  ])
  assert.ok(catalog.presets.every(item => typeof item.note === 'string' && item.note.length > 0))
  assert.equal(catalog.defaultPresetId, 'plan_jin_60s_ref')
  assert.deepEqual(selectPresetOptions(catalog).map(item => item.value), catalog.presets.map(item => item.id))
  const options = selectPresetOptions(catalog)
  assert.deepEqual(options.map(item => item.category), ['verified', 'verified', 'pending'])
  // 旧预设不在可见目录里，但引擎仍支持按 id 读取，避免旧存档/机制基线断链。
  assert.equal(catalog.presets.some(item => item.id === 'plan_jin' || item.id === 'plan_zanfei'), false)
  assert.ok(getPresetInput('plan_jin').rows.length === 48)
  assert.ok(getPresetInput('plan_zanfei').rows.length === 67)

  const zf = simulateAxis(getPresetInput('plan_zanfei_50s_ref'))
  const jin = simulateAxis(getPresetInput('plan_jin_60s_ref'))
  const pendingInput = getPresetInput('plan_feiluosui_pending')
  const pending = simulateAxis(pendingInput)
  assert.equal(Math.round(zf.total), 5627049)
  assert.equal(Math.round(jin.total), 3863026)
  assert.equal(pendingInput.rows.length, 69)
  assert.deepEqual(getTeamView(pendingInput).map(member => member.name), ['绯雪', '洛瑟菈', '穗穗'])
  assert.deepEqual(Object.keys(pendingInput.skillSegmentOverrides), ['绯雪|a02'])
  assert.equal(Math.round(pending.total), 3177123)
  // 0 链绯雪【锻雪·归刃】按无常世起手 1 点（不是满值 3）；2 链起才是 3 点。
  assert.equal(pending.resourceStateLedger.find(record => record.before?.['绯雪'])?.before?.['绯雪'].dg, 1)
  const c2Input = { ...pendingInput, loadout: { ...pendingInput.loadout, 绯雪: { ...pendingInput.loadout['绯雪'], chain: 2 } } }
  assert.equal(simulateAxis(c2Input).resourceStateLedger.find(record => record.before?.['绯雪'])?.before?.['绯雪'].dg, 3)
  // 反向自证：待核验轴固化的帧表覆盖真正作用到团队成员视图；摘掉后招式段表回到默认空值。
  const skillOf = input => getTeamView(input).find(member => member.name === '绯雪')
    .skills.find(skill => skill.id === 'a02')
  const { skillSegmentOverrides, ...withoutOverride } = pendingInput
  assert.equal(skillOf(withoutOverride).segments, null)
  assert.deepEqual(skillOf(pendingInput).segments, skillSegmentOverrides['绯雪|a02'].segments)
})

test('默认载入已核验轴；切换到待核验轴与自建轴时保留轴库来源，刷新后不回落草稿', () => {
  const disk = memory()
  const boot = () => {
    const team = createTeamStore()
    return { team, workspace: createPlanStore(team, () => disk) }
  }
  const first = boot()
  assert.equal(first.team.current.value.input.presetId, 'plan_jin_60s_ref')
  assert.equal(first.team.current.value.input.rows.length, 112)
  assert.equal(first.workspace.activePreset.value, 'plan_jin_60s_ref')

  assert.equal(first.workspace.selectPreset('plan_feiluosui_pending'), true)
  assert.equal(first.workspace.active.value, null)
  assert.equal(first.workspace.activePreset.value, 'plan_feiluosui_pending')
  assert.equal(first.team.current.value.input.rows.length, 69)
  assert.equal(Object.hasOwn(first.team.current.value.input, 'skillSegmentOverrides'), true)
  assert.match(first.workspace.exportFile(), /"name": "01绯洛穗-冒烟"/)
  assert.match(first.workspace.exportFile(), /69 行 · 末行 35\.17 秒/)

  assert.equal(first.workspace.selectPreset('plan_zanfei_50s_ref'), true)
  assert.equal(first.team.current.value.input.rows.length, 139)
  assert.equal(first.workspace.activePreset.value, 'plan_zanfei_50s_ref')
  first.workspace.saveAs('赞菲光自建', '我的说明')
  assert.equal(first.workspace.active.value, '赞菲光自建')
  assert.equal(first.workspace.activePreset.value, null)
  assert.equal(first.workspace.plans.value[0].note, '我的说明')

  const second = boot()
  assert.equal(second.workspace.active.value, '赞菲光自建')
  assert.equal(second.workspace.plans.value[0].note, '我的说明')
  assert.equal(second.team.current.value.input.rows.length, 139)
  second.workspace.selectPreset('plan_jin_60s_ref')
  const third = boot()
  assert.equal(third.workspace.activePreset.value, 'plan_jin_60s_ref')
  assert.equal(third.team.current.value.input.presetId, 'plan_jin_60s_ref')
  assert.equal(third.team.current.value.input.rows.length, 112)
})

test('备注可写可不写，随重命名/工作区/导出导入往返，且不进入计算 input', () => {
  const disk = memory()
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => disk)
  workspace.saveAs('无备注方案')
  assert.equal(workspace.plans.value.find(plan => plan.name === '无备注方案').note, '')
  assert.equal(workspace.setNote('第一版说明'), true)
  assert.equal(workspace.plans.value.find(plan => plan.name === '无备注方案').note, '第一版说明')
  assert.equal(Object.hasOwn(workspace.plans.value[0].input, 'note'), false)
  workspace.rename('改名方案')
  assert.equal(workspace.plans.value.find(plan => plan.name === '改名方案').note, '第一版说明')
  assert.throws(() => workspace.setNote('字'.repeat(501)), /500/)
  assert.equal(workspace.setNote(''), true)
  assert.equal(workspace.plans.value.find(plan => plan.name === '改名方案').note, '')
  assert.equal(workspace.setNote('导出用备注\n第二行'), true)

  const exported = workspace.exportFile()
  const parsed = readPlan(JSON.parse(exported))
  assert.equal(parsed.name, '改名方案')
  assert.equal(parsed.note, '导出用备注\n第二行')
  assert.equal(JSON.parse(exported).input.note, undefined)

  const savedWorkspace = readWorkspace(disk.getItem(storageKey))
  assert.equal(savedWorkspace.plans[0].note, '导出用备注\n第二行')
  assert.equal(savedWorkspace.activePreset, null)

  const targetDisk = memory()
  const targetTeam = createTeamStore()
  const target = createPlanStore(targetTeam, () => targetDisk)
  target.saveAs('已有方案', '旧备注')
  assert.equal(target.importFile(exported, '改名方案.json'), true)
  const imported = target.plans.value.find(plan => plan.name === '改名方案')
  assert.equal(imported.note, '导出用备注\n第二行')
  assert.equal(target.active.value, '改名方案')
  // 同名再次导入作为副本，备注原样带过去
  assert.equal(target.importFile(exported, '改名方案.json'), true)
  assert.equal(target.active.value, '改名方案 (2)')
  assert.equal(target.plans.value.find(plan => plan.name === '改名方案 (2)').note, '导出用备注\n第二行')
})

test('方案下拉按三类分组并显示备注；空自建轴有原因提示；切换后仍可重新载入同一预设', async t => {
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => memory())
  const options = selectPresetOptions(team.catalog)
  const server = await componentServer(t)
  const { default: Controls } = await server.ssrLoadModule('/src/plans/PlanControls.vue.test-client.js')
  const errors = []
  const find = mountComponent(t, Controls, { workspace, options, onError: message => errors.push(message) })
  const select = find(node => node.tag === 'select')
  const groups = select.children.filter(node => node.tag === 'optgroup')
  assert.deepEqual(groups.map(node => node.props.label), ['已核验轴', '待核验轴', '自建轴'])
  const optionsOf = group => group.children.filter(node => node.tag === 'option')
  assert.deepEqual(optionsOf(groups[0]).filter(node => !node.props.disabled).map(node => node.props.value),
    ['preset:plan_zanfei_50s_ref', 'preset:plan_jin_60s_ref'])
  assert.deepEqual(optionsOf(groups[1]).filter(node => !node.props.disabled).map(node => node.props.value),
    ['preset:plan_feiluosui_pending'])
  assert.equal(optionsOf(groups[2]).some(node => Object.hasOwn(node.props, 'disabled') && textOf(node).includes('暂无自建轴')), true)
  assert.match(textOf(find(node => node.tag === 'section')), /自建轴.*保存在当前浏览器/)

  assert.equal(select.props.value, 'draft')
  assert.match(textOf(find(node => node.tag === 'option' && node.props.value === 'draft')), /01今折守-双喷轴.*当前草稿/)

  select.props.onChange({ currentTarget: { value: 'preset:plan_feiluosui_pending' } })
  await nextTick()
  assert.equal(workspace.activePreset.value, 'plan_feiluosui_pending')
  assert.equal(team.current.value.input.rows.length, 69)
  assert.equal(select.props.value, 'draft')
  assert.match(textOf(find(node => node.props['data-axis-note'] !== undefined)), /待核验轴/)
  assert.match(textOf(find(node => node.props['data-axis-note'] !== undefined)), /01 绯洛穗|01绯洛穗/)

  // 即使当前草稿基于这个待核验轴，再次选择同一项也应该重新载入（值始终是 draft）。
  workspace.selectPreset('plan_jin_60s_ref')
  await nextTick()
  assert.equal(team.current.value.input.rows.length, 112)
  const selectAgain = find(node => node.tag === 'select')
  selectAgain.props.onChange({ currentTarget: { value: 'preset:plan_jin_60s_ref' } })
  assert.equal(workspace.activePreset.value, 'plan_jin_60s_ref')
  assert.equal(team.current.value.input.rows.length, 112)

  // 自建方案备注输入与展示
  workspace.saveAs('自建备注轴')
  await nextTick()
  const noteInput = find(node => node.props['aria-label'] === '方案备注')
  assert.ok(noteInput)
  noteInput.props.onChange({ target: { value: '这是自建轴备注' } })
  assert.equal(workspace.plans.value.find(plan => plan.name === '自建备注轴').note, '这是自建轴备注')
  assert.deepEqual(errors, [])
})

test('仅本地/内网入口连接 /api 局域网存档，GitHub Pages 等静态站不轮询', () => {
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'https:', hostname: 'shenglant25.github.io' }), false)
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'https:', hostname: 'wuwa.example.pages.dev' }), false)
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'file:', hostname: '' }), false)
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'http:', hostname: '127.0.0.1' }), true)
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'http:', hostname: 'localhost' }), true)
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'http:', hostname: '192.168.1.23' }), true)
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'http:', hostname: '10.0.0.8' }), true)
  assert.equal(shouldUseRemoteWorkspace({ protocol: 'http:', hostname: 'example.com' }), false)
})
