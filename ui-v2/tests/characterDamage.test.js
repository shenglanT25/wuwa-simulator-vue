import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { characterDamageByType } from '../src/analysis/characterDamage.js'

const member = { key: 'zan', name: '赞妮' }
const hits = [
  { chr: 'zan', type: '重击', elem: '衍射', dmg: 20, types: ['重击', '光噪效应'] },
  { chr: '赞妮', type: '重击', elem: '衍射', dmg: 10 },
  { chr: 'zan', type: '共鸣解放', elem: '衍射', dmg: 60 },
  { chr: 'zan', elem: '衍射', dmg: 10 },
  { chr: 'fei', type: '共鸣解放', elem: '衍射', dmg: 100 },
]

test('单角色图表按主伤害类型汇总，保留未知项，支持角色别名且命中不重复', () => {
  assert.deepEqual(characterDamageByType(hits, member), [
    { type: '共鸣解放', damage: 60, share: .6 },
    { type: '重击', damage: 30, share: .3 },
    { type: '未记录类型', damage: 10, share: .1 },
  ])
  assert.deepEqual(characterDamageByType(hits, { key: 'fei', name: '菲比' }), [
    { type: '共鸣解放', damage: 100, share: 1 },
  ])
})

test('角色伤害分布计入该角色触发的异常效应持续伤害', () => {
  const effects = [
    { t: 1, name: '光噪效应', dmg: 40, ticks: 1 },
    { t: 2, name: '光噪效应', dmg: 15, ticks: 1 },
    { t: 3, name: '霜渐效应', dmg: 25, ticks: 1 },
  ]
  const owners = [
    { index: 0, owner: 'zan', by: 'zan' },
    { index: 1, owner: '', by: '菲比' },
    { index: 2, owner: '赞妮', by: 'zan' },
  ]
  const zan = characterDamageByType(hits, member, effects, owners)
  assert.deepEqual(zan.map(item => [item.type, item.damage]), [
    ['共鸣解放', 60], ['光噪效应', 40], ['重击', 30], ['霜渐效应', 25], ['未记录类型', 10],
  ])
  assert.ok(Math.abs(zan.reduce((total, item) => total + item.share, 0) - 1) < 1e-12)
  // 只有同角色归属的效应进入该角色；其他角色触发的效应不串账。
  const fei = characterDamageByType(hits, { key: 'fei', name: '菲比' }, effects, owners)
  assert.deepEqual(fei, [
    { type: '共鸣解放', damage: 100, share: 100 / 115 },
    { type: '光噪效应', damage: 15, share: 15 / 115 },
  ])
})

test('伤害总览实际渲染角色分布入口', async t => {
  const server = await componentServer(t)
  const { default: Summary } = await server.ssrLoadModule('/src/layout/TopSummaryBar.vue')
  const html = await renderToString(createSSRApp(Summary, { result: { hits, total: 200, duration: 2 }, members: [member] }))
  assert.match(html, /class="summary-actions"[^>]*>(?:<!--\[-->)?<button[^>]*aria-haspopup="dialog"[^>]*>角色伤害分布<\/button>/)
  assert.match(html, /<dialog[^>]*aria-label="角色伤害分布"/)
  const { default: ClientSummary } = await server.ssrLoadModule('/src/layout/TopSummaryBar.vue.test-client.js')
  const find = mountComponent(t, ClientSummary, {
    result: { hits, total: 200, duration: 2 }, members: [member, { key: 'fei', name: '菲比' }],
  })
  find(node => node.props.class === 'damage-chart-open').props.onClick()
  await nextTick()
  assert.ok(find(node => node.text === '60 · 60.0%'))
  assert.ok(find(node => node.text === '30 · 30.0%'))
  find(node => node.tag === 'select').props.onChange({ target: { value: 'fei' } })
  await nextTick()
  assert.ok(find(node => node.text === '100 · 100.0%'))
  assert.equal(find(node => node.text === '重击'), undefined)
})
