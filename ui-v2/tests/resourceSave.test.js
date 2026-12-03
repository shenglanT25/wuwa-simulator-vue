import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { createTeamStore } from '../src/team/teamStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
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
    row, settings: { mult: 50, resource: { label: '资源' }, fields: [], conditionKeys: [], buffs: {}, states: {} },
    saveResources: (draft, sameSkill) => {
      saves.push([draft, sameSkill])
      return draft.spend === '-1' ? { error: '资源值无效' } : { count: sameSkill ? 3 : 1 }
    },
    apply: draft => (applications.push({ ...draft }), ''),
  })
  const button = text => find(node => node.tag === 'button' && node.text === text)
  const enter = (placeholder, value) => find(node => node.props.placeholder === placeholder).props.onInput({ target: { value } })
  assert.equal(button('保存资源到本行').props.disabled, true)
  enter('技能库 50%', '70')
  enter('自动', '0')
  await nextTick()
  button('保存资源到本行').props.onClick()
  await nextTick()
  assert.ok(find(node => node.props.role === 'status' && node.text === '已应用到本行并重算'))
  enter('自动', '-1')
  await nextTick()
  button('保存资源到同技能行').props.onClick()
  await nextTick()
  assert.ok(find(node => node.props.role === 'alert' && node.text === '资源值无效'))
  assert.equal(find(node => node.props.placeholder === '自动').props.value, '-1')
  enter('自动', '10')
  await nextTick()
  button('保存资源到同技能行').props.onClick()
  await nextTick()
  assert.ok(find(node => node.props.role === 'status' && node.text === '已应用到 3 行并重算'))
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  assert.deepEqual(saves, [[{ spend: '0' }, false], [{ spend: '-1' }, true], [{ spend: '10' }, true]])
  assert.deepEqual(applications, [{ mult: '70' }])
})
