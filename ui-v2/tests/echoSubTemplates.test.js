import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { createTeamStore } from '../src/team/teamStore.js'
import { createEchoSubTemplateStore, echoSubTemplateStorageKey } from '../src/team/echoSubTemplates.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

function memory() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}
const clone = value => JSON.parse(JSON.stringify(value))

function fixture() {
  const team = createTeamStore()
  const member = team.current.value.members[0]
  const draft = clone(member.echo)
  draft.slots[0].subs = ['攻击%']
  draft.subTier = 3
  draft.fixedAtk = true
  return { team, member, draft, options: team.catalog.echo }
}

test('模板保存、读取、重命名、删除只持久化副词条布局', () => {
  const disk = memory()
  const store = createEchoSubTemplateStore(() => disk)
  const { draft } = fixture()
  store.save(draft, '  我的模板  ', '测试套装')
  const first = store.list().templates[0]
  assert.equal(first.name, '我的模板')
  assert.equal(first.setName, '测试套装')
  assert.deepEqual(first.slots, draft.slots.map(slot => ({ subs: slot.subs })))
  assert.deepEqual(Object.keys(first.slots[0]), ['subs'])
  assert.equal(first.subTier, 3)
  assert.equal(first.fixedAtk, true)
  assert.equal('team' in first, false)
  assert.equal('character' in first, false)
  assert.equal(JSON.parse(disk.getItem(echoSubTemplateStorageKey))[0].id, first.id)
  store.rename(first.id, '新名称')
  assert.equal(store.list().templates[0].name, '新名称')
  store.remove(first.id)
  assert.deepEqual(store.list().templates, [])
  assert.throws(() => store.remove(first.id), /不存在/)
})

test('套用模板只更新 draft 的副词条与档位设置，保留主词条和 COST', () => {
  const { member, draft, options } = fixture()
  const template = clone(draft)
  template.slots = draft.slots.map(slot => ({ subs: slot.subs }))
  const current = clone(member.echo)
  const before = JSON.stringify(current)
  const result = createEchoSubTemplateStore(memory).apply(template, current, options)
  assert.equal(JSON.stringify(current), before)
  assert.deepEqual(result.draft.slots.map(slot => [slot.star, slot.main]), current.slots.map(slot => [slot.star, slot.main]))
  assert.deepEqual(result.draft.slots[0].subs, ['攻击%'])
  assert.equal(result.draft.subTier, 3)
  assert.equal(result.draft.fixedAtk, true)
  assert.deepEqual(result.warnings, [])
})

test('未知词条保留对应原值并提示，槽数和每槽数量不匹配会拒绝', () => {
  const { member, draft, options } = fixture()
  const store = createEchoSubTemplateStore(memory)
  const template = clone(draft)
  template.slots[0].subs.push('未来词条')
  assert.throws(() => store.apply(template, draft, options), /未知词条无原值/)
  const current = clone(member.echo)
  current.slots[0].subs = ['攻击%', '攻击固定']
  const result = store.apply(template, current, options)
  assert.deepEqual(result.draft.slots[0].subs, ['攻击%', '攻击固定'])
  assert.match(result.warnings[0], /未知词条已保留原值/)
  const wrongSlots = clone(template)
  wrongSlots.slots.pop()
  assert.throws(() => store.apply(wrongSlots, current, options), /需要 5 个声骸槽/)
  const tooMany = clone(template)
  tooMany.slots[0].subs = Array.from({ length: options.maxSubs + 1 }, () => '攻击%')
  assert.throws(() => store.apply(tooMany, current, options), /最多 5 条副词条/)
})

test('切换角色或预设后同一 localStorage 仍能读取模板库', () => {
  const disk = memory()
  const first = createEchoSubTemplateStore(() => disk)
  const { draft } = fixture()
  first.save(draft, '跨角色模板')
  const second = createTeamStore()
  assert.equal(second.selectPreset('plan_zanfei'), true)
  assert.equal(createEchoSubTemplateStore(() => disk).list().templates[0].name, '跨角色模板')
})

test('localStorage 不可用或损坏时降级，不阻断正常配装', () => {
  const store = createEchoSubTemplateStore(() => null)
  assert.match(store.list().error, /读取失败/)
  assert.throws(() => store.save({ slots: [] }, '模板'), /未提供本地存储/)
  const broken = memory()
  broken.setItem(echoSubTemplateStorageKey, '{')
  assert.match(createEchoSubTemplateStore(() => broken).list().error, /读取失败/)
  const team = createTeamStore()
  assert.equal(team.applyEchoLoadout(team.current.value.members[0].key, clone(team.current.value.members[0].echo)), true)
})

test('套用模板不绕过 COST 校验，也不直接提交到 team', () => {
  const { team, member, draft, options } = fixture()
  const template = clone(draft)
  template.slots = draft.slots.map(slot => ({ subs: slot.subs }))
  const before = team.current.value
  createEchoSubTemplateStore(memory).apply(template, member.echo, options)
  assert.equal(team.current.value, before)
  draft.slots.forEach(slot => { slot.star = 3 })
  assert.throws(() => createEchoSubTemplateStore(memory).apply(template, draft, options), /总 COST/)
})

test('高级配装界面可保存模板、按套装筛选、套用草稿并提示存储失败', async t => {
  const disk = memory()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: disk })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  const team = createTeamStore()
  const member = team.current.value.members[0]
  const before = team.current.value
  const store = createEchoSubTemplateStore(() => disk)
  store.save(member.echo, '另一套装', '另一套装')
  const server = await componentServer(t)
  const { default: Dialog } = await server.ssrLoadModule('/src/team/EchoLoadoutDialog.vue.test-client.js')
  const find = mountComponent(t, Dialog, {
    member, catalog: team.catalog, options: team.catalog.echo,
    apply: (key, value) => team.applyEchoLoadout(key, value) ? '' : team.error.value,
  })
  const button = (text) => find(node => node.tag === 'button' && node.text === text)
  button('高级配装').props.onClick({ currentTarget: button('高级配装') })
  await nextTick()
  const names = []
  find(node => { if (node.tag === 'button') names.push(node.text); return false })
  assert.ok(button('保存当前布局为模板'), `保存按钮不存在；实际按钮：${JSON.stringify(names)}`)
  button('保存当前布局为模板').props.onClick()
  await nextTick()
  assert.equal(team.current.value, before)
  assert.equal(find(node => node.tag === 'fieldset' && node.props.class === 'echo-sub-templates').children.length > 0, true)
  assert.match(find(node => node.tag === 'p' && node.props.role === 'status').text, /已保存/)
  const actions = find(node => node.props.class === 'template-actions')
  const filterLabel = actions.children.find(node => node.tag === 'label' && node.children.some(child => child.text.includes('按套装筛选')))
  const filter = filterLabel.children.find(node => node.tag === 'select')
  filter.props['onUpdate:modelValue']('另一套装')
  await nextTick()
  assert.equal(find(node => node.tag === 'ul' && node.props.class === 'template-list').children.filter(node => node.tag === 'li').length, 1)
  filter.props['onUpdate:modelValue']('')
  await nextTick()
  assert.equal(find(node => node.tag === 'ul' && node.props.class === 'template-list').children.filter(node => node.tag === 'li').length, 2)
  button('套用到草稿').props.onClick()
  await nextTick()
  assert.equal(team.current.value, before)
  const statuses = []
  find(node => { if (node.tag === 'p' && node.props.role === 'status') statuses.push(node.text); return false })
  const alerts = []
  find(node => { if (node.tag === 'p' && node.props.role === 'alert') alerts.push(node.text); return false })
  assert.match(statuses.join(' '), /请确认后点/, `状态=${JSON.stringify(statuses)}；错误=${JSON.stringify(alerts)}`)
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  await nextTick()
  assert.ok(team.current.value.input.loadout[member.key])
})

test('模板存储失败在高级配装中提示，原配装表单仍可提交', async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem() { throw new Error('权限拒绝') }, setItem() { throw new Error('权限拒绝') },
  } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  const team = createTeamStore()
  const member = team.current.value.members[0]
  const server = await componentServer(t)
  const { default: Dialog } = await server.ssrLoadModule('/src/team/EchoLoadoutDialog.vue.test-client.js')
  const find = mountComponent(t, Dialog, {
    member, catalog: team.catalog, options: team.catalog.echo,
    apply: (key, value) => team.applyEchoLoadout(key, value) ? '' : team.error.value,
  })
  const open = find(node => node.tag === 'button' && node.text === '高级配装')
  open.props.onClick({ currentTarget: open })
  await nextTick()
  assert.match(find(node => node.tag === 'p' && node.props.role === 'alert').text, /读取失败.*权限拒绝/)
  assert.ok(find(node => node.tag === 'form'))
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  await nextTick()
  assert.ok(team.current.value.input.loadout[member.key])
})
