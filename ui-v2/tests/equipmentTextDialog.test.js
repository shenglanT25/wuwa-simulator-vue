import assert from 'node:assert/strict'
import test from 'node:test'
import { h, nextTick, reactive } from 'vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import vue from '@vitejs/plugin-vue'
import { equipmentTextSource } from '../build/equipmentTextSource.js'

const catalog = {
  characters: [{ key: 'zan', name: '赞妮' }],
  sets: [
    { id: 'yongzhu', name: '此间永驻之光' },
    { id: 'qingyun', name: '轻云出月' },
  ],
}
const member = {
  key: 'zan', name: '赞妮', slot: 'main', chain: 0,
  weaponName: '焰光裁定', weapon: 1, weapons: ['焰光裁定', '千古洑流'],
  set: 'yongzhu', first4c: '梦魇·哀声鸷', echoes: ['梦魇·哀声鸷', '无常凶鹭'],
}
const textOf = node => node.text + (node.children ?? []).map(textOf).join('')

test('角色卡有统一装备文本入口，展示武器、套装与首位声骸三段原文', async t => {
  const server = await componentServer(t, { configFile: false, plugins: [vue(), equipmentTextSource()] })
  const { default: Card } = await server.ssrLoadModule('/src/team/CharSlotCard.vue')
  const html = await renderToString(createSSRApp(Card, { member, catalog, members: [member] }))
  assert.match(html, /<button[^>]*class="equipment-text-open"[^>]*>装备文本<\/button>/)
  assert.match(html, /<dialog[^>]*aria-label="赞妮 · 装备文本"/)
  assert.match(html, /破暗者/)
  assert.match(html, /2件：衍射伤害提升10%/)
  assert.match(html, /5件：角色为敌人添加【光噪效应】/)
  assert.match(html, /273\.60%[\s\S]*光噪效应/)
})

test('切换下拉后文本实时更新，打开装备文本不触发配装变更', async t => {
  const server = await componentServer(t, { configFile: false, plugins: [vue(), equipmentTextSource()] })
  const { default: Card } = await server.ssrLoadModule('/src/team/CharSlotCard.vue.test-client.js')
  const current = reactive({ ...member })
  const loadouts = []
  const Wrapper = {
    setup: () => () => h(Card, {
      member: current, catalog, members: [current],
      onLoadout: (...args) => loadouts.push(args),
    }),
  }
  const find = mountComponent(t, Wrapper, {})
  const open = find(node => node.tag === 'button' && node.text === '装备文本')
  assert.ok(open)
  open.props.onClick({ currentTarget: open })
  await nextTick()
  const dialog = find(node => node.tag === 'dialog')
  assert.equal(dialog.open, true)
  assert.equal(loadouts.length, 0, '查看文本不得修改配装')
  assert.ok(textOf(dialog).includes('破暗者'))

  current.weaponName = '千古洑流'
  current.set = 'qingyun'
  current.first4c = '无常凶鹭'
  await nextTick()
  const updated = textOf(dialog)
  assert.ok(updated.includes('流涡无垠'))
  assert.ok(updated.includes('轻云出月'))
  assert.ok(updated.includes('无常凶鹭'))
  assert.ok(!updated.includes('破暗者'))
  assert.equal(loadouts.length, 0)
})

test('三类文本缺档都明确提示，不用其他条目顶替', async t => {
  const server = await componentServer(t, { configFile: false, plugins: [vue(), equipmentTextSource()] })
  const { default: Card } = await server.ssrLoadModule('/src/team/CharSlotCard.vue')
  const missing = { ...member, weaponName: '沉冥', set: 'missing-set', first4c: '不存在的声骸' }
  const html = await renderToString(createSSRApp(Card, { member: missing, catalog, members: [missing] }))
  assert.match(html, /本地武器文本未收录「沉冥」/)
  assert.match(html, /本地套装文本未收录「missing-set」/)
  assert.match(html, /本地首位声骸文本未收录「不存在的声骸」/)
})
