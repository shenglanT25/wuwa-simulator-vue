import assert from 'node:assert/strict'
import test from 'node:test'
import { h, nextTick } from 'vue'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

test('手机轴卡替换本行技能，沿用桌面提交、重算和存档', async t => {
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue.test-client.js')
  const restore = []
  for (const [key, value] of Object.entries({
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    window: new EventTarget(), document: Object.assign(new EventTarget(), { documentElement: { clientHeight: 800 } }),
    ResizeObserver: class { observe() {} disconnect() {} }, cancelAnimationFrame() {},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    restore.push(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const reference = createTeamStore()
  const desktop = createRotationStore(reference)
  const member = team.current.value.members[0]
  const skill = member.skills.find(item => item.type === '普攻')
  const next = member.skills.find(item => item.type === '共鸣技能')
  assert.ok(skill && next)
  const rows = [{ chr: member.name, t: 1.25, skill: skill.id, mult: 123, res: 7, pre: 2 },
    { chr: member.key, t: 2, skill: skill.id }]
  for (const store of [team, reference]) assert.ok(store.replaceRows(rows), store.error.value)
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  createPlanStore(team, () => storage).saveAs('手机技能替换')
  const key = rotation.rows.value[0].key
  const find = mountComponent(t, { render: () => h(View, {
    rows: rotation.rows.value, names: new Map(), members: team.current.value.members,
    result: team.current.value.result, rotation,
  }) })
  // 宿主卸载时仍需要模拟的浏览器全局。
  t.after(() => restore.forEach(reset => reset()))
  const picker = find(node => node.props['aria-label'] === '切换第 1 步技能')
  assert.ok(picker)
  const options = picker.children.filter(node => node.tag === 'optgroup')
    .flatMap(group => group.children.filter(node => node.tag === 'option').map(node => node.props.value))
  assert.deepEqual(new Set(options), new Set(member.skills.map(item => item.id)))
  assert.equal(picker.children.some(node => node.props.value === '进战'), false)
  const invalid = { value: '无此技能' }
  picker.props.onChange({ currentTarget: invalid })
  assert.equal(invalid.value, skill.id)
  assert.equal(team.current.value.input.rows[0].skill, skill.id)
  assert.ok(desktop.updateRow(desktop.rows.value[0].key, 'skill', next.id), reference.error.value)
  const before = team.current.value.result.total
  picker.props.onChange({ currentTarget: { value: next.id } })
  await nextTick()
  assert.equal(picker.props.value, next.id)
  assert.equal(rotation.rows.value[0].key, key)
  assert.deepEqual(team.current.value.input.rows, [{ ...rows[0], skill: next.id }, rows[1]])
  assert.deepEqual(team.current.value, reference.current.value)
  assert.notEqual(team.current.value.result.total, before)
  const restored = createTeamStore()
  createPlanStore(restored, () => storage)
  assert.deepEqual(restored.current.value.input, team.current.value.input)
})
