import assert from 'node:assert/strict'
import test from 'node:test'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { EVENT_TYPES } from '../src/rotation/axisEvent.js'
import { EVENT_FIELDS, eventFieldsFor } from '../src/rotation/axisEventFields.js'
import { rowStatusBadges } from '../src/rotation/axisRowBadges.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'

test('七类事件字段矩阵与派单逐项一致，未知类型不猜字段', () => {
  assert.deepEqual(Object.keys(EVENT_FIELDS), Object.keys(EVENT_TYPES))
  for (const type of ['revive', 'fieldEnter', 'down']) {
    assert.deepEqual(eventFieldsFor(type), ['chr', 't', 'target', 'note'], type)
  }
  assert.deepEqual(eventFieldsFor('damaged'), ['chr', 't', 'target', 'note', 'hpAfter'])
  assert.deepEqual(eventFieldsFor('modeSwitch'), ['chr', 't', 'mode'])
  for (const type of ['lockOn', 'switchTarget']) assert.deepEqual(eventFieldsFor(type), ['chr', 't', 'target'])
  assert.deepEqual(eventFieldsFor('unknown'), ['chr', 't', 'target', 'note'])
})

test('事件编辑器切换类型时真实挂载/卸载字段，不改写原事件结构', async t => {
  const server = await componentServer(t)
  const { default: Dialog } = await server.ssrLoadModule('/src/rotation/AxisEventDialog.vue.test-client.js')
  const dialog = shallowRef(null)
  const calls = []
  const members = [{ key: 'ams', name: '爱弥斯', echo: { modes: ['震谐', '聚爆'], mode: '震谐' } }]
  const Host = defineComponent({ setup: () => () => h(Dialog, { ref: dialog, members, apply: (...args) => { calls.push(args); return '' } }) })
  const find = mountComponent(t, Host, {})
  dialog.value.open({ key: 'e1', t: 2, chr: 'ams', event: 'damaged', target: '怪A', hpAfter: 25, note: '保留' })
  await nextTick()
  const labels = () => ['事件角色', '事件时间（秒）', '事件目标模态', '事件目标', '受击后血量', '事件备注']
    .filter(label => find(node => node.props['aria-label'] === label))
  assert.deepEqual(labels(), ['事件角色', '事件时间（秒）', '事件目标', '受击后血量', '事件备注'])
  const type = find(node => node.tag === 'select' && node.props['aria-label'] === '事件类型')
  for (const [event, expected] of Object.entries({
    revive: ['事件角色', '事件时间（秒）', '事件目标', '事件备注'],
    fieldEnter: ['事件角色', '事件时间（秒）', '事件目标', '事件备注'],
    modeSwitch: ['事件角色', '事件时间（秒）', '事件目标模态'],
    lockOn: ['事件角色', '事件时间（秒）', '事件目标'],
    switchTarget: ['事件角色', '事件时间（秒）', '事件目标'],
    down: ['事件角色', '事件时间（秒）', '事件目标', '事件备注'],
  })) {
    type.props['onUpdate:modelValue'](event)
    await nextTick()
    assert.deepEqual(labels(), expected, event)
  }
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  assert.deepEqual(calls, [[{ t: 2, chr: 'ams', event: 'down', mode: '震谐', target: '怪A', hpAfter: 25, note: '保留' }, 'e1']])
})

test('状态徽标只标记特殊设置，事件与默认行无噪声', () => {
  assert.deepEqual(rowStatusBadges({ skill: 'a1', mult: null, times: 1, res: 0 }), [])
  assert.deepEqual(rowStatusBadges({ event: 'down', skipBuffs: true, res: 2 }), [])
  assert.deepEqual(rowStatusBadges({ skill: 'a1', mult: 0, res: 2, skipBuffs: true }, 3), ['手改', '资源', '关Buff', '派生'])
  assert.deepEqual(rowStatusBadges({ skill: 'a1', times: 2, spend: 0, buffStates: { x: 'off' } }), ['手改', '资源', '关Buff'])
  assert.deepEqual(rowStatusBadges({ skill: 'a1', buffStates: { x: 'on' } }), [])
})

test('轴行展示投影保留徽标所需的手改与关 Buff 字段', () => {
  const team = createTeamStore()
  const member = team.current.value.members[0]
  assert.ok(team.replaceRows([{ chr: member.key, t: 0, skill: member.skills[0].id, mult: 123, skipBuffs: true }]), team.error.value)
  const row = createRotationStore(team).rows.value[0]
  assert.equal(row.mult, 123)
  assert.equal(row.skipBuffs, true)
  assert.deepEqual(rowStatusBadges(row), ['手改', '关Buff'])
})

test('手机主卡只保留检查/编辑与更多，移动复制删除不重复直出', async t => {
  const server = await componentServer(t)
  const { default: Card } = await server.ssrLoadModule('/src/rotation/AxisRowCard.vue.test-client.js')
  const html = await renderToString(createSSRApp(Card, {
    row: { key: 'r1', rowIndex: 0, t: 1, chr: 'jin', skill: 'a1', direct: 10, hitCount: 1 },
    names: new Map(), skills: [], rowCount: 2,
  }))
  assert.match(html, /技能 · jin · a1/)
  assert.match(html, /class="card-edit-button"[^>]*>编辑<\/button>/)
  assert.match(html, /class="card-more"/)
  assert.equal((html.match(/>更多<\/summary>/g) ?? []).length, 1)
  for (const label of ['上移第 1 步', '下移第 1 步', '复制第 1 步', '删除第 1 步']) assert.ok(html.includes(label))
  assert.equal((html.match(/data-action="copy"/g) ?? []).length, 1)
})

test('统一添加入口可选技能或事件，技能走既有 appendSkill', async t => {
  const server = await componentServer(t)
  const { default: Menu } = await server.ssrLoadModule('/src/rotation/AxisAddRowMenu.vue.test-client.js')
  const calls = []
  const events = []
  const members = [{ key: 'jin', name: '今汐', skills: [{ id: 'a1', name: '普攻', type: '普攻' }] }]
  const Host = defineComponent({ setup: () => () => h(Menu, { rows: [], members, appendSkill: (...args) => { calls.push(args); return true }, onAddEvent: () => events.push('event') }) })
  const find = mountComponent(t, Host, {})
  assert.ok(find(node => node.props['aria-label'] === '添加行类型'))
  const picker = find(node => node.props['aria-label'] === '添加技能（第 0 秒）')
  picker.props['onUpdate:modelValue']('a1')
  await nextTick()
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  assert.deepEqual(calls, [['jin', 'a1']])
  const type = find(node => node.props['aria-label'] === '添加行类型')
  type.props['onUpdate:modelValue']('event')
  await nextTick()
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  assert.deepEqual(events, ['event'])
})
