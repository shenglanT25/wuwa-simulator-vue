import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { createTeamStore } from '../src/team/teamStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const button = (find, text) => find(node => node.tag === 'button' && node.text === text)

test('手机队员抽屉可打开高级配装并把主、副词条修改应用到当前方案', async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', {
    configurable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'matchMedia', previous)
    else delete globalThis.matchMedia
  })
  const team = createTeamStore()
  const before = team.current.value
  const member = before.members[0]
  const { catalog } = team
  const server = await componentServer(t)
  const { default: Drawer } = await server.ssrLoadModule('/src/layout/MobileNavDrawer.vue.test-client.js')
  const find = mountComponent(t, Drawer, {
    members: before.members, catalog,
    applyEcho: (key, draft) => team.applyEchoLoadout(key, draft) ? '' : team.error.value,
  })
  const avatar = find(node => node.props['data-avatar'] === member.slot)
  avatar.props.onClick({ currentTarget: avatar })
  await nextTick()
  const editor = button(find, '高级配装')
  assert.ok(editor, '队员抽屉须提供高级配装入口')
  editor.props.onClick({ currentTarget: editor })
  await nextTick()
  const first = find(node => node.props['data-echo-slot'] === 1)
  const main = first.children.find(node => node.props.class === 'main-fields').children[1].children.find(node => node.tag === 'select')
  const replacement = catalog.echo.stars.find(item => item.cost === member.echo.slots[0].star).mains
    .find(item => item.k !== member.echo.slots[0].main).k
  assert.equal(main.props.value, member.echo.slots[0].main)
  main.props.onChange({ target: { value: replacement } })
  const last = find(node => node.props['data-echo-slot'] === 5)
  const remove = last.children.find(node => node.props.class === 'sub-field').children.find(node => node.tag === 'button')
  remove.props.onClick()
  await nextTick()
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  await nextTick()
  const changed = team.current.value
  assert.equal(changed.input.loadout[member.key].slots[0].main, replacement)
  assert.deepEqual(changed.input.loadout[member.key].slots[4].subs, member.echo.slots[4].subs.slice(1))
  assert.notEqual(changed.result.total, before.result.total)
})
