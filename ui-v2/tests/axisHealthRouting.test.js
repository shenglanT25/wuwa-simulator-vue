import assert from 'node:assert/strict'
import test from 'node:test'
import { defineComponent, h, nextTick } from 'vue'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

function installHost(t, confirm) {
  for (const [key, value] of Object.entries({
    matchMedia: () => Object.assign(new EventTarget(), { matches: true }),
    window: Object.assign(new EventTarget(), { innerHeight: 900 }),
    document: Object.assign(new EventTarget(), { documentElement: { clientHeight: 900, clientWidth: 1280 } }),
    ResizeObserver: class { observe() {} disconnect() {} }, confirm,
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
}

test('体检入口 → 筛选 → 定位 → 改倍率重算 → 再定位，拒绝换行后仍可保存原行资源', async t => {
  let prompts = 0, accept = false
  installHost(t, () => { prompts++; return accept })
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue.test-client.js')
  const team = createTeamStore()
  assert.ok(team.restoreInput({ version: 1, team: { main: '绯雪', sub1: '穗穗', sub2: '守岸人' }, rows: [
    { t: 1, chr: '绯雪', skill: 'a02', times: 1, xl: 0, resourceOverrides: { old: 1 } },
    { t: 2, chr: '穗穗', skill: '延1', times: 1, pre: 600 },
  ] }), team.error.value)
  const rotation = createRotationStore(team)
  const names = new Map(team.current.value.members.map(m => [m.key, m.name]))
  const Host = defineComponent({ setup: () => () => h(View, { rows: rotation.rows.value, rotation, names,
    members: team.current.value.members, result: team.current.value.result, timing: {}, resourceRules: {}, zoneLabels: {},
    timerDisplay: value => value, timerToActual: value => value }) })
  const find = mountComponent(t, Host, {})
  const attr = key => find(n => n.props[key] !== undefined)
  const issue = code => find(n => n.props['data-issue'] === code)
  const panel = () => find(n => n.tag === 'dialog' && n.props['aria-labelledby'] === 'axis-health-title')
  const field = () => find(n => n.props['aria-label'] === '雪锈 本行前值')
  async function click(button) { button.props.onClick(); await nextTick(); await nextTick() }
  async function locate(code) { await click(issue(code).children.find(n => n.tag === 'button')) }
  const before = JSON.stringify(team.current.value.input)
  await click(attr('data-axis-health'))
  assert.ok(panel().open)
  assert.ok(issue('dead-field') && issue('stuck-badge'))
  await click(find(n => n.props['data-filter'] === 'P0'))
  assert.equal(issue('dead-field'), undefined)
  await click(find(n => n.props['data-filter'] === 'P2'))
  await locate('stuck-badge')
  assert.ok(!panel().open)
  assert.equal(JSON.stringify(team.current.value.input), before)
  field().props.onInput({ target: { value: '2' } })
  find(n => n.props.placeholder?.startsWith('技能库 ')).props.onInput({ target: { value: '123' } })
  find(n => n.tag === 'form' && n.parent?.props.class === 'row-settings').props.onSubmit({ preventDefault() {} })
  await nextTick()
  assert.equal(team.current.value.input.rows[0].mult, 123)
  assert.equal(field().props.value, '2')
  // 同一条动作移动到另一位置，草稿跟随行键。回到原顺序后继续检查跨行动作。
  for (const expected of [1, 0]) {
    assert.ok(team.replaceRows([...team.current.value.input.rows].reverse()))
    await nextTick()
    assert.equal(team.current.value.input.rows[expected].chr, '绯雪')
    assert.equal(field().props.value, '2')
  }
  await click(attr('data-inspector-health'))
  await locate('dead-field')
  assert.equal(prompts, 1)
  assert.equal(field().props.value, '2')
  await click(attr('data-save-resource-state'))
  assert.equal(team.current.value.input.rows[0].resourceStateOverrides.before.雪锈, 2)
  assert.equal(team.current.value.input.rows[1].resourceStateOverrides, undefined)
  field().props.onInput({ target: { value: '0' } })
  accept = true
  await click(attr('data-inspector-health'))
  await locate('dead-field')
  assert.equal(prompts, 2)
  assert.ok(attr('data-clear-dead-fields'))
  assert.equal(field(), undefined)
})
