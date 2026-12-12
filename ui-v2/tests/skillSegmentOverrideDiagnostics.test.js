import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const diagnostic = () => ({
  storageKey: 'ww-skill-segment-overrides/1',
  raw: '{"schema":"ww-skill-segment-overrides/1","overrides":{"bad-key":{}}}',
  message: '本地技能帧表存档损坏：技能帧表覆盖键必须是 chr|code：bad-key',
  issues: [{ key: 'bad-key', message: '技能帧表覆盖键必须是 chr|code：bad-key', repairable: true }],
})
const walk = root => {
  const out = []
  const visit = node => { if (!node) return; out.push(node); for (const child of node.children ?? []) visit(child) }
  visit(root)
  return out
}
const textOf = node => walk(node).map(item => item.text).filter(Boolean).join('')

test('SSR：损坏存档诊断点名存储键与坏键，并提供修复/清空入口', async t => {
  const server = await componentServer(t)
  const { default: Diagnostics } = await server.ssrLoadModule('/src/rotation/SkillSegmentOverrideDiagnostics.vue')
  const html = await renderToString(createSSRApp({ render: () => h(Diagnostics, {
    message: diagnostic().message, diagnostic: diagnostic(), repair: () => '', clear: () => '',
  }) }))
  assert.match(html, /data-seg-override-diagnostic/)
  assert.match(html, /ww-skill-segment-overrides\/1/)
  assert.match(html, /bad-key/)
  assert.match(html, /系统不会自动删字段/)
  assert.match(html, /data-seg-override-repair/)
  assert.match(html, /data-seg-override-clear/)
  assert.match(html, /查看损坏原文/)
})

test('SSR：无法解析的旧存档只点名存储键，修复按钮禁用但清空可用', async t => {
  const server = await componentServer(t)
  const { default: Diagnostics } = await server.ssrLoadModule('/src/rotation/SkillSegmentOverrideDiagnostics.vue')
  const value = { ...diagnostic(), raw: 'broken', issues: [{ key: diagnostic().storageKey, message: '不是合法 JSON', repairable: false }] }
  const html = await renderToString(createSSRApp({ render: () => h(Diagnostics, { message: value.message, diagnostic: value }) }))
  const repair = html.match(/<button[^>]*data-seg-override-repair[^>]*>/)?.[0] ?? ''
  assert.match(repair, /disabled/)
  assert.match(html, /无法自动修复，请清空后重新导入/)
})

test('客户端：诊断面板不自动删数据，点击修复/清空才调用入口并显示结果', async t => {
  const server = await componentServer(t)
  const { default: Diagnostics } = await server.ssrLoadModule('/src/rotation/SkillSegmentOverrideDiagnostics.vue.test-client.js')
  const calls = []
  const find = mountComponent(t, Diagnostics, {
    message: diagnostic().message,
    diagnostic: diagnostic(),
    repair: () => { calls.push('repair'); return '' },
    clear: () => { calls.push('clear'); return '' },
  })
  const nodes = () => walk(find(node => node.tag === 'section'))
  assert.deepEqual(calls, [], '仅显示诊断不得自动修数据')
  nodes().find(node => node.props?.['data-seg-override-repair'] !== undefined).props.onClick()
  await nextTick()
  assert.deepEqual(calls, ['repair'])
  assert.match(textOf(nodes().find(node => node.props?.role === 'status')), /已移除坏键并保留合法帧表/)
  nodes().find(node => node.props?.['data-seg-override-clear'] !== undefined).props.onClick()
  await nextTick()
  assert.deepEqual(calls, ['repair', 'clear'])
  assert.match(textOf(nodes().find(node => node.props?.role === 'status')), /已清空全部本机帧表覆盖/)
})
