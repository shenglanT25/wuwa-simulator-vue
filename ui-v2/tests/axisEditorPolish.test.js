import assert from 'node:assert/strict'
import test from 'node:test'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import { simulateAxis } from '../src/engine/bridge.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const snow = { t: 0.1 + 0.2, chr: '绯雪', skill: 'a02', times: 1 }
const oldTerm = '山河水境额外伤害'
function setup(rows) {
  const team = createTeamStore()
  assert.ok(team.restoreInput({ version: 1, team: { main: '绯雪', sub1: '漂泊者-衍射', sub2: '穗穗' }, rows }), team.error.value)
  return [team, createRotationStore(team)]
}
const load = async (t, file) => (await (await componentServer(t)).ssrLoadModule(`/src/rotation/${file}.vue.test-client.js`)).default
const input = (node, value) => node.props.onInput({ target: { value } })
const submit = (find, elements = []) => find(n => n.tag === 'form').props.onSubmit({ currentTarget: { elements }, preventDefault() {} })
const badge = (find, label) => find(n => n.props['data-badge'] === label)
const alert = find => find(n => n.props.role === 'alert')?.text
function mountForm(t, Form, team, rotation, index = 0) {
  return mountComponent(t, defineComponent({ setup: () => () => {
    const key = rotation.rows.value[index].key
    return h(Form, { ...rotation.inspectSettings(index), apply: draft => rotation.applyRowOverrides(key, draft) })
  } }), {})
}

test('状态徽标使用生产轴投影：时序首行显式 0、有段计划及孤立切人策略分别可辨', async t => {
  const [team, rotation] = setup([
    { ...snow, t: 4, xl: 2, switchPolicy: 'cancel' }, { ...snow, xl: 0, segPlan: { at: 'last' } },
  ])
  const rows = rotation.rows.value
  const Badges = await load(t, 'AxisRowBadges')
  const first = mountComponent(t, Badges, { row: rows[1] })
  const late = mountComponent(t, Badges, { row: rows[0] })
  assert.equal(badge(first, '起手').props.title, '雪锈=0')
  assert.ok(badge(first, '段计划'))
  assert.ok(!badge(first, '切人策略未启用'))
  assert.ok(badge(late, '切人策略未启用'))
  assert.ok(!badge(late, '起手') && !badge(late, '段计划'))
  assert.equal(rotation.applyRowOverrides(rows[1].key, { fields: { xl: '' } }), '')
  assert.ok(!Object.hasOwn(team.current.value.input.rows[1], 'xl'))
  assert.deepEqual(rotation.rows.value[1].axisStartFields, [])
  t.diagnostic('状态读数：起手「雪锈=0」／段计划／切人策略未启用')
})

test('旧资源一键只清死键；保留 0、其他行、草稿及完整计算结果', async t => {
  const [team, rotation] = setup([
    { t: 0, chr: '漂泊者-衍射', skill: 'e11', resourceOverrides: { before: 0, spend: 11, dead: 9 } },
    { ...snow, resourceOverrides: { spend: 5, dead: 8 } },
  ])
  const { result: before, input: saved } = team.current.value
  const key = rotation.rows.value[0].key
  assert.match(rotation.applyRowOverrides(key, { __clearResourceOverrides: ['dead', 'before'] }), /只能清除/)
  assert.equal(team.current.value.input, saved)
  const Form = await load(t, 'RowOverrideForm')
  const find = mountForm(t, Form, team, rotation)
  const mult = find(n => n.props.placeholder?.startsWith('技能库 '))
  input(mult, '123')
  find(n => Object.hasOwn(n.props, 'data-clear-legacy-resource')).props.onClick()
  await nextTick()
  assert.equal(mult.props.value, '123')
  assert.deepEqual(team.current.value.input.rows[0].resourceOverrides, { before: 0, spend: 11 })
  assert.equal(team.current.value.input.rows[1], saved.rows[1])
  assert.ok(!find(n => Object.hasOwn(n.props, 'data-legacy-resource')))
  assert.equal(rotation.applyRowOverrides(rotation.rows.value[1].key, { __clearResourceOverrides: ['dead', 'spend'] }), '')
  assert.ok(!Object.hasOwn(team.current.value.input.rows[1], 'resourceOverrides'))
  assert.deepEqual(team.current.value.result, before)
  t.diagnostic(`清除前后总伤均为 ${before.total}，完整结果深比较一致`)
})

test('本行设置绕过原生拦截并行内拒绝次数、起手越界及浏览器 badInput，改正后可提交', async t => {
  const [team, rotation] = setup([snow])
  const find = mountForm(t, await load(t, 'RowOverrideForm'), team, rotation)
  const times = find(n => Object.hasOwn(n.props, 'data-row-times'))
  const seed = find(n => n.props['data-axis-start'] === 'xl')
  const original = team.current.value.input
  assert.ok(find(n => n.tag === 'form').props.novalidate !== undefined)
  input(times, '0'); submit(find); await nextTick()
  assert.match(alert(find), /次数须为正整数/)
  assert.equal(times.props.value, '0')
  assert.equal(team.current.value.input, original)
  input(times, '2'); input(seed, '4'); submit(find); await nextTick()
  assert.match(alert(find), /雪锈不得超过 3/)
  assert.equal(seed.props.value, '4')
  assert.equal(team.current.value.input, original)
  let focused = false
  submit(find, [{ validity: { badInput: true }, getAttribute: () => '雪锈轴起手值', focus() { focused = true } }]); await nextTick()
  assert.match(alert(find), /雪锈轴起手值需要有效数值/)
  assert.ok(focused)
  input(seed, '0'); submit(find); await nextTick()
  assert.deepEqual([team.current.value.input.rows[0].times, team.current.value.input.rows[0].xl], [2, 0])
  assert.equal(alert(find), undefined)
})

test('废弃条件无候选，高级文本也不能新加或改值；存量可保留、单独移除并维持计算', async t => {
  const [team, rotation] = setup([{ t: 0, chr: '穗穗', skill: '延1', cond: { [oldTerm]: 1 } }, { ...snow }])
  const key = rotation.rows.value[0].key
  const original = team.current.value.input, before = team.current.value.result
  assert.match(rotation.applyRowOverrides(rotation.rows.value[1].key, { cond: `${oldTerm}=1` }), /已废弃/)
  const find = mountForm(t, await load(t, 'RowOverrideForm'), team, rotation)
  assert.ok(!find(n => n.tag === 'option' && n.props.value === oldTerm))
  const text = () => find(n => n.props.placeholder === '例如 缚罪标记=1')
  input(text(), `${oldTerm}=2`); submit(find); await nextTick()
  assert.match(alert(find), /已废弃/)
  assert.equal(text().props.value, `${oldTerm}=2`)
  assert.equal(team.current.value.input, original)
  input(text(), `${oldTerm}=1 还没写完`); await nextTick()
  find(n => n.props['aria-label'] === `移除条件 ${oldTerm}`).props.onClick(); await nextTick()
  assert.equal(text().props.value, '还没写完')
  input(text(), `${oldTerm}=1`); submit(find); await nextTick()
  assert.deepEqual(team.current.value.input.rows[0].cond, { [oldTerm]: 1 })
  find(n => n.props['aria-label'] === `移除条件 ${oldTerm}`).props.onClick()
  await nextTick()
  submit(find); await nextTick()
  assert.deepEqual(team.current.value.input.rows[0].cond, {})
  assert.deepEqual(team.current.value.result, { ...before, calculationSettings: {
    ...before.calculationSettings, conditionKeys: before.calculationSettings.conditionKeys.filter(key => key !== oldTerm),
  } })
  t.diagnostic(`旧条件移除前后总伤均为 ${before.total}，仅可用条件目录少该旧键`)
  assert.match(rotation.applyRowOverrides(key, { cond: `${oldTerm}=1` }), /已废弃/)
})

test('快捷轴级输入拒绝越界、小数整数项和非法文本；同一行重算保留草稿，只提交编辑键', async t => {
  const Fields = await load(t, 'RowAxisInputs')
  const ctx = shallowRef([{ key: 'a', label: '层数', value: 2, min: 0, max: 3, type: 'int' },
    { key: 'b', label: '间隔', value: 1, type: 'num' }])
  const writes = []
  const find = mountComponent(t, defineComponent({ setup: () => () => h(Fields, {
    inputs: ctx.value, apply: patch => { writes.push(patch); return '' },
  }) }), {})
  const field = label => find(n => n.props['aria-label'] === label)
  const save = async () => { find(n => Object.hasOwn(n.props, 'data-save-axis-inputs')).props.onClick(); await nextTick() }
  for (const [raw, message] of [['4', /层数.*超过 3/], ['1.5', /层数.*整数/], ['abc', /层数.*有效数值/]]) {
    input(field('层数'), raw); await save()
    assert.match(alert(find), message)
    assert.equal(field('层数').props.value, raw)
    assert.deepEqual(writes, [])
  }
  ctx.value = ctx.value.map((field, i) => ({ ...field, value: i ? 8 : 2 })); await nextTick()
  assert.equal(field('层数').props.value, 'abc')
  assert.equal(field('间隔').props.value, '8')
  input(field('层数'), '0'); await save()
  assert.deepEqual(writes, [{ a: 0 }])
})

test('行检查器显示 0.3 秒与 1.2 秒，不改源时间', async t => {
  const Drawer = await load(t, 'RowBreakdownDrawer')
  const result = simulateAxis({ version: 1, team: { main: '绯雪' }, rows: [snow] })
  const row = selectRowBreakdown(result, 0)
  row.hits[0].targetState = { 状态: { stacks: 2, until: 0.4 + 0.8 } }
  const find = mountComponent(t, Drawer, { row, names: new Map() })
  assert.equal(find(n => n.props.class === 'drawer-row-time').text, '0.3 秒')
  assert.ok(find(n => n.tag === 'li' && n.text.includes('截止 1.2 秒')))
  assert.equal(row.t, 0.30000000000000004)
  assert.equal(row.hits[0].targetState.状态.until, 1.2000000000000002)
})
