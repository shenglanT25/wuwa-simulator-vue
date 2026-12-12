import test from 'node:test'
import assert from 'node:assert/strict'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'
import { useAxisInsertion } from '../src/rotation/useAxisInsertion.js'

function snow(chain = 0, extra = {}) {
  return { version: 1, team: { main: '绯雪', sub1: '千咲', sub2: '守岸人' }, loadout: { 绯雪: { chain } }, rows: [
    { t: 0, chr: '绯雪', event: 'fieldEnter' },
    { t: 1, chr: '绯雪', skill: 'a02', times: 1, res: 0, ...extra },
    { t: 2, chr: '绯雪', skill: 'r01', times: 1, res: 0 },
  ] }
}
const settings = input => getRowSettings(input, 1, simulateAxis(input))
const inputEvent = value => ({ target: { value } })
const load = async (t, name) => (await (await componentServer(t)).ssrLoadModule(`/src/rotation/${name}.vue.test-client.js`)).default

test('起手读 seedAxis 完成时的真值，排除声明默认、事件行和本行前覆盖', () => {
  for (const [chain, expected] of [[0, 1], [3, 3]]) {
    const ctx = settings(snow(chain, { resourceStateOverrides: { before: { 雪锈: 2 } } }))
    assert.equal(ctx.fieldsFirstRow, 2)
    assert.equal(ctx.fieldsInitial.xl, expected)
    assert.equal(ctx.resourceStateRecords[0].before.绯雪.雪锈, 2)
  }
})

test('进战标记和未按时间排序的轴均按引擎首拍定位起手入口', () => {
  const input = snow()
  input.rows[0] = { t: 0, chr: '绯雪', skill: '进战' }
  input.rows[1].t = 3
  input.rows[2].xl = 2
  const result = simulateAxis(input)
  const first = getRowSettings(input, 2, result)
  assert.equal(first.fieldsFirstRow, 3)
  assert.equal(first.fieldsActive, true)
  assert.equal(first.fieldsInitial.xl, 2)
  assert.equal(getRowSettings(input, 1, result).fieldsActive, false)
})

test('显式 0 可保存，清空只删除目标键，未编辑的起手值保持不变', () => {
  const input = snow(0, { xl: 2, fxHy: 20 })
  const apply = fields => { input.rows[1] = parseRowOverrides(input, 1, { fields }) }
  apply({ xl: '0' })
  assert.equal(input.rows[1].xl, 0)
  assert.equal(settings(input).fieldsInitial.xl, 0)
  apply({ xl: '' })
  assert.ok(!Object.hasOwn(input.rows[1], 'xl'))
  assert.equal(input.rows[1].fxHy, 20)
  assert.equal(settings(input).fieldsInitial.xl, 1)
  assert.throws(() => apply({ xl: 'bad' }), /有限数值/)
})

test('起手表单自动读数不落入草稿，显式零和恢复自动走实际提交入口', async t => {
  const Form = await load(t, 'RowOverrideForm')
  const input = snow(), ctx = shallowRef(settings(input)), patches = []
  function apply(patch) {
    patches.push(JSON.parse(JSON.stringify(patch)))
    input.rows[1] = parseRowOverrides(input, 1, patch)
    ctx.value = settings(input)
    return ''
  }
  const find = mountComponent(t, defineComponent({ setup: () => () => h(Form, { row: input.rows[1], settings: ctx.value, apply }) }), {})
  const field = () => find(n => n.props['data-axis-start'] === 'xl')
  const reset = () => find(n => n.props['aria-label'] === '雪锈 恢复自动')
  async function submit() { find(n => n.tag === 'form').props.onSubmit({ preventDefault() {} }); await nextTick() }
  assert.equal(Number(field().props.value), 1)
  assert.ok(reset().props.disabled)
  find(n => n.props.placeholder?.startsWith('技能库 ')).props.onInput(inputEvent('123'))
  await submit()
  assert.deepEqual(patches[0], { mult: '123' })
  field().props.onInput(inputEvent('0'))
  await submit()
  assert.equal(input.rows[1].xl, 0)
  assert.ok(!reset().props.disabled)
  reset().props.onClick()
  await submit()
  assert.deepEqual(patches[2], { fields: { xl: '' } })
  assert.equal(Number(field().props.value), 1)
  assert.ok(!Object.hasOwn(input.rows[1], 'xl'))
})

test('资源草稿在同一行重算和保存失败后保留，保存回读夹取值，取消恢复已存值', async t => {
  const Section = await load(t, 'ResourceFlowSection')
  const input = snow(), ctx = shallowRef(settings(input))
  let fail = true
  const save = patch => {
    if (fail) return '暂不能保存'
    input.rows[1] = parseRowOverrides(input, 1, patch)
    ctx.value = settings(input)
    return ''
  }
  const find = mountComponent(t, defineComponent({ setup: () => () => h(Section, { settings: ctx.value, save }) }), {})
  const field = () => find(n => n.props['aria-label'] === '雪锈 本行前值')
  const saveButton = () => find(n => n.props['data-save-resource-state'] !== undefined)
  field().props.onInput(inputEvent('2'))
  await nextTick()
  input.rows[1] = parseRowOverrides(input, 1, { mult: '123', fields: { xl: '0' } })
  ctx.value = settings(input)
  await nextTick()
  assert.equal(find(n => n.props['data-resource'] === '雪锈').children.find(n => n.tag === 'td').text, '0')
  assert.equal(field().props.value, '2')
  assert.ok(!saveButton().props.disabled)
  await saveButton().props.onClick()
  assert.equal(field().props.value, '2')
  assert.ok(find(n => n.props.role === 'alert'))
  fail = false
  field().props.onInput(inputEvent('99'))
  await saveButton().props.onClick()
  await nextTick()
  assert.equal(field().props.value, '3')
  assert.ok(saveButton().props.disabled)
  field().props.onInput(inputEvent('0'))
  await nextTick()
  find(n => n.text === '放弃改动').props.onClick()
  await nextTick()
  assert.equal(field().props.value, '3')
})

test('抽屉关闭、Esc、行后插入先确认，拒绝不改轴，换行清草稿，卸载移除离页保护', async t => {
  const Drawer = await load(t, 'RowBreakdownDrawer')
  const input = snow(), result = simulateAxis(input), index = shallowRef(1), drawer = shallowRef(null)
  const win = new EventTarget(), oldWindow = globalThis.window, oldConfirm = globalThis.confirm
  let accepted = false, prompts = 0, inserted = 0, api
  globalThis.window = win
  globalThis.confirm = () => { prompts++; return accepted }
  t.after(() => { globalThis.window = oldWindow; globalThis.confirm = oldConfirm })
  const Host = defineComponent({ setup() {
    api = useAxisInsertion({ rows: [], rotation: { insertAfter() { inserted++ } } }, drawer, () => {}, () => 1)
    return () => h(Drawer, { ref: drawer, names: new Map(), row: selectRowBreakdown(result, index.value),
      editContext: { settings: getRowSettings(input, index.value, result) } })
  } })
  const find = mountComponent(t, Host, {})
  drawer.value.open()
  const field = () => find(n => n.props['aria-label'] === '雪锈 本行前值')
  field().props.onInput(inputEvent('2'))
  await nextTick()
  const leave = () => win.dispatchEvent(new Event('beforeunload', { cancelable: true }))
  assert.equal(leave(), false)
  find(n => n.text === '关闭').props.onClick()
  find(n => n.tag === 'dialog').props.onCancel({ preventDefault() {} })
  api.insert(false)
  assert.equal(inserted, 0)
  assert.equal(prompts, 3)
  assert.ok(drawer.value.isOpen())
  assert.equal(field().props.value, '2')
  accepted = true
  if (drawer.value.confirmLeave()) index.value = 2
  await nextTick()
  assert.equal(field().props.value, '')
  assert.ok(leave())
  assert.ok(drawer.value.close())
  assert.equal(prompts, 4)
})
