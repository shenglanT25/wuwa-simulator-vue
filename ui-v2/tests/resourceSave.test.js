import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { createTeamStore } from '../src/team/teamStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

test('保存资源按角色与技能匹配，每次只写提交的资源子字段并随方案恢复', () => {
  const team = createTeamStore()
  assert.ok(team.selectPreset('plan_zanfei'), team.error.value)
  const rotation = createRotationStore(team)
  const { members, input } = team.current.value
  const rover = members.find(member => member.name === '漂泊者-衍射')
  const existing = input.rows.find(row => [rover.key, rover.name].includes(row.chr) && row.skill === 'e11')
  const rows = [
    { ...existing, chr: rover.key, resourceOverrides: { before: 70, spend: 5 } },
    { ...existing, chr: rover.name, t: 1, mult: 123, pre: 2, resourceOverrides: { before: 81, spend: 17 } },
    { t: 2, chr: 'zan', skill: 'e11', res: 0 },
    { ...existing, t: 3, skill: 'e12' },
  ]
  assert.ok(team.replaceRows(rows), team.error.value)
  const disk = new Map()
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) }
  const plans = createPlanStore(team, () => storage)
  plans.saveAs('资源覆盖')
  const keys = rotation.rows.value.map(row => row.key)
  const current = () => team.current.value.input.rows
  assert.deepEqual(rotation.saveRowResources(keys[0], { resourceOverrides: { before: 0 }, mult: 999 }, false), { count: 1 })
  assert.deepEqual(current(), [{ ...rows[0], resourceOverrides: { before: 0, spend: 5 } }, ...rows.slice(1)])
  assert.deepEqual(rotation.saveRowResources(keys[0], { resourceOverrides: { before: null }, pre: 999 }, true), { count: 2 })
  assert.deepEqual(current(), [
    { ...rows[0], resourceOverrides: { before: null, spend: 5 } },
    { ...rows[1], resourceOverrides: { before: null, spend: 17 } },
    ...rows.slice(2),
  ])
  assert.deepEqual(rotation.rows.value.map(row => row.key), keys)
  const state = team.current.value
  assert.match(rotation.saveRowResources(keys[0], { resourceOverrides: { before: 101 } }, true).error, /整数/)
  assert.equal(team.current.value, state)
  assert.equal(state.result.resourceLedger.find(entry => entry.rowIndex === 1).requested, 17)
  const restored = createTeamStore()
  createPlanStore(restored, () => storage)
  assert.deepEqual(restored.current.value.input.rows, current())
})

test('资源区两个按钮提交各自范围，保留待提交的倍率', async t => {
  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const row = { skill: 'e11', spend: null, res: 0 }
  const saves = [], applications = []
  const find = mountComponent(t, Form, {
    row, settings: { mult: 50, resource: { label: '测试资源' }, fields: [], conditionKeys: [], buffs: {}, states: {}, spendUsable: true },
    sameSkillSteps: [1, 2, 3],
    saveResources: (draft, sameSkill) => {
      saves.push([draft, sameSkill])
      return draft.spend === '-1' ? { error: '资源值无效' } : { count: sameSkill ? 3 : 1 }
    },
    apply: draft => (applications.push({ ...draft }), ''),
  })
  const button = text => find(node => node.tag === 'button' && (node.text === text || node.text.startsWith(text)))
  const enter = (placeholder, value) => find(node => node.props.placeholder === placeholder).props.onInput({ target: { value } })
  assert.equal(button('仅应用到本行').props.disabled, true)
  enter('技能库 50%', '70')
  enter('自动', '0')
  await nextTick()
  button('仅应用到本行').props.onClick()
  await nextTick()
  assert.ok(find(node => node.props.role === 'status' && node.text === '已应用到第 1 步并重算'))
  enter('自动', '-1')
  await nextTick()
  button('应用到同角色同技能行').props.onClick()
  await nextTick()
  assert.ok(find(node => node.props.role === 'alert' && node.text === '资源值无效'))
  assert.equal(find(node => node.props.placeholder === '自动').props.value, '-1')
  enter('自动', '10')
  await nextTick()
  button('应用到同角色同技能行').props.onClick()
  await nextTick()
  assert.ok(find(node => node.props.role === 'status' && node.text === '已应用到 3 行（第 1、2、3 步）并重算'))
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  assert.deepEqual(saves, [[{ spend: '0' }, false], [{ spend: '-1' }, true], [{ spend: '10' }, true]])
  assert.deepEqual(applications, [{ mult: '70' }])
})

test('绯雪锻雪·归刃：编辑时拒绝越界 4 并留草稿，旧轴仍按上限 3 结算', async t => {
  const team = createTeamStore()
  const input = { version: 1, team: { main: '绯雪', sub1: null, sub2: null }, rows: [
    { t: 0, chr: '绯雪', skill: 'r11', mult: null, times: 1, res: 0 },
    { t: 1, chr: '绯雪', skill: 'r11', mult: null, times: 1, res: 0 },
  ] }
  assert.ok(team.restoreInput(input), team.error.value)
  const rotation = createRotationStore(team)
  const keys = rotation.rows.value.map(row => row.key)
  const settings = getRowSettings(input, 0, team.current.value.result)
  assert.equal(settings.resource.label, '锻雪·归刃')
  assert.equal(settings.resource.cap, 3)
  assert.equal(settings.resource.auto, false)
  // ★ critical-resource-fix（2026-12-10）：【锻雪·归刃】已是**真资源**（上限 3、默认满值、`skillPool:true`）——
  //   轴行「资源」列 > 0 = 显式手填（旧口径）；列 = 0 且行上没有 `fxDg` 字段 ⇒ 读真实资源（默认满值 3）；
  //   **显式 0** 的通道 = 轴行字段 `fxDg: 0`（`DATA_AXIS_FIELDS.绯雪`）。
  const damageAt = (res, extra) => simulateAxis({ ...input, rows: [{ ...input.rows[0], res, ...(extra ?? {}) }] }).hits[0].dmg
  const baseDamage = damageAt(0, { fxDg: 0 })
  assert.ok(Math.abs((damageAt(3) - baseDamage) / (damageAt(1) - baseDamage) - 3) < 1e-12, '引擎应按 3 点锻雪·归刃结算资源增量')
  assert.equal(damageAt(4), damageAt(3), '越界 4 点应按真实上限 3 结算')
  assert.equal(damageAt(0), damageAt(3), '资源列 0 + 无行字段 ⇒ 读真实资源（默认满值 3）')
  assert.ok(damageAt(0, { fxDg: 0 }) < damageAt(0), '显式 0（行字段 fxDg:0）必须覆盖默认满值')

  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const find = mountComponent(t, Form, {
    row: input.rows[0], settings,
    saveResources: (draft, sameSkill) => rotation.saveRowResources(keys[0], draft, sameSkill),
    apply: () => '', resourceRules: {}, applyResourceRules: () => {}, zoneLabels: {},
  })
  const resourceInput = () => find(node => node.tag === 'input' && node.props['data-edit-resource'] !== undefined && node.props.max === 3)
  assert.ok(resourceInput(), '行编辑器资源上限应读取技能数据的 3')
  const save = async (value, sameSkill) => {
    resourceInput().props.onInput({ target: { value } })
    await nextTick()

    find(node => node.tag === 'button' && (sameSkill ? node.text.startsWith('应用到同角色同技能行') : node.text === '仅应用到本行')).props.onClick()
    await nextTick()
  }
  await save('3', false)
  assert.deepEqual(team.current.value.input.rows.map(row => row.res), [3, 0])
  await save('4', true)
  assert.match(find(node => node.props.role === 'alert').text, /资源不得超过 3/)

  assert.equal(resourceInput().props.value, '4')
  assert.deepEqual(team.current.value.input.rows.map(row => row.res), [3, 0])
  await save('3', true)
  assert.deepEqual(team.current.value.input.rows.map(row => row.res), [3, 3])
  await save('0', true)
  assert.deepEqual(team.current.value.input.rows.map(row => row.res), [0, 0])
  await save('', true)
  assert.deepEqual(team.current.value.input.rows.map(row => row.res), [0, 0])
})
