import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { encodeFrameTable } from '../src/rotation/skillSegmentFrames.js'

// 技能帧表编辑器（parallel/skill-segments-frame-editor）：SSR 渲染 + 客户端挂载（交互）。
// 判据取向：① 没有 segments 也能编辑（按 hits 生成空白表并明确「不会参与计算」）；
// ② 保存走注入的 save(chr, code, segments)，非法输入**硬拦**（save 一次都不许调）；
// ③ 恢复默认/导入导出都有可见输出。

const videoTable = () => ({
  fps: 60, status: 'video', calibrated: true,
  steps: [
    { id: 's1', name: '第1段', hit: 0, startFrame: 0, damageFrame: 9, endFrame: 24, cancelFromFrame: 15, cancelToFrame: 24 },
    { id: 's2', name: '第2段', hit: 1, startFrame: 24, damageFrame: 30, endFrame: 45, cancelFromFrame: 45, cancelToFrame: 45 },
  ],
  endFrame: 45, source: 'video:probe.mp4#frame1831', note: 'probe',
})
// 生产里没有 segments 的技能（大多数技能都只有 hits / coopSegments）。
const bareSkill = () => ({ id: 'a01', name: '普攻第一段伤害', hits: [51.08, 76.5], coopSegments: [1] })

async function ssrServer(t) {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  return server
}

const walk = root => {
  const out = []
  const visit = node => {
    if (!node) return
    out.push(node)
    for (const child of node.children ?? []) visit(child)
  }
  visit(root)
  return out
}
const collectAll = find => walk(find(node => node.tag === 'section'))
const texts = node => walk(node).map(current => (current.tag === '#text' ? current.text : current.text)).filter(Boolean)
const buttons = nodes => nodes.filter(node => node.tag === 'button')
const buttonByText = (nodes, label) => buttons(nodes).find(node => texts(node).join('') === label)
const statusText = nodes => {
  const node = nodes.find(item => item.props?.['data-seg-frame-status'] !== undefined)
  return node ? texts(node).join('') : ''
}

test('SSR：没有 segments 的技能按 hits 生成空白帧表，明确提示未校准不参与计算', async t => {
  const server = await ssrServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue')
  const html = await renderToString(createSSRApp({ render: () => h(Editor, { chr: 'fei', skill: bareSkill() }) }))
  assert.match(html, /data-seg-frame-editor/)
  assert.match(html, /data-seg-frame-blank/)
  assert.match(html, /尚未校准，不会参与计算/)
  assert.match(html, /<option value="pending-video"/)
  assert.equal(html.match(/data-seg-step=/g)?.length, 2)
  // 倍率 / 协同只读来自 hits / coopSegments
  assert.match(html, /51\.08/)
  assert.match(html, /76\.5/)
  assert.match(html, /data-seg-coop[^>]*>协同/)
  assert.match(html, /保存并重算/)
  assert.match(html, /恢复默认/)
  assert.match(html, /导出全部本地帧表/)
  assert.match(html, /导入全部本地帧表/)
  assert.match(html, /清空全部本机帧表覆盖/)
})

test('SSR：全局与段字段使用中文主标签，英文 key 保留为小字', async t => {
  const server = await ssrServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue')
  const html = await renderToString(createSSRApp({ render: () => h(Editor, { chr: 'fei', skill: bareSkill(), override: { segments: videoTable() } }) }))
  for (const label of ['帧率', '帧表状态', '已校准', '动作结束帧', '帧表来源', '备注', '段号', '段名称', '倍率段', '技能倍率', '开始帧', '伤害判定帧', '本段结束帧', '可取消起始帧', '可取消结束帧', '协同段']) {
    assert.ok(html.includes(label), `缺少中文标签：${label}`)
  }
  for (const key of ['fps', 'status', 'calibrated', 'endFrame', 'source', 'note', 'name', 'hit', 'startFrame', 'damageFrame', 'cancelFromFrame', 'cancelToFrame']) {
    assert.match(html, new RegExp(`<small class="seg-frame-key"[^>]*>${key}</small>`), `缺少英文 key 小字：${key}`)
  }
  const head = html.match(/<thead[^>]*>[\s\S]*?<\/thead>/)?.[0] ?? ''
  for (const label of ['段号', '段名称', '倍率段', '技能倍率', '开始帧', '伤害判定帧', '本段结束帧', '可取消起始帧', '可取消结束帧', '协同段']) {
    assert.ok(head.includes(label), `桌面表头缺少中文：${label}`)
  }
})

test('SSR：手机逐段卡片包含标题、只读信息和全部帧位输入', async t => {
  const server = await ssrServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue')
  const html = await renderToString(createSSRApp({ render: () => h(Editor, { chr: 'fei', skill: bareSkill(), override: { segments: videoTable() } }) }))
  assert.match(html, /data-seg-mobile-cards/)
  assert.equal(html.match(/data-seg-mobile-step=/g)?.length, 2)
  const firstCard = html.match(/<article[^>]*data-seg-mobile-step="0"[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? ''
  const secondCard = html.match(/<article[^>]*data-seg-mobile-step="1"[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? ''
  assert.match(firstCard, /第 1 段/)
  assert.match(secondCard, /第 2 段/)
  for (const label of ['段名称', '倍率段', '技能倍率', '协同段', '开始帧', '伤害判定帧', '本段结束帧', '可取消起始帧', '可取消结束帧']) {
    assert.ok(firstCard.includes(label), `手机卡片缺少字段：${label}`)
  }
  assert.equal(firstCard.match(/<input/g)?.length, 6, '名称输入 + 五个帧位输入')
  assert.match(firstCard, /data-seg-hit/)
  assert.match(firstCard, /data-seg-mult/)
  assert.match(firstCard, /data-seg-coop/)
  assert.match(secondCard, /data-seg-coop[^>]*>协同/)
})

test('CSS 契约：桌面表格最小 960px，≤720px 隐藏表格并显示两列手机卡片', () => {
  const editorSource = readFileSync(new URL('../src/rotation/SkillSegmentFrameEditor.vue', import.meta.url), 'utf8')
  const tableSource = readFileSync(new URL('../src/rotation/SkillSegmentFrameTable.vue', import.meta.url), 'utf8')
  const mobileSource = readFileSync(new URL('../src/rotation/SkillSegmentFrameMobileCards.vue', import.meta.url), 'utf8')
  assert.match(tableSource, /\.seg-frame-table\s*\{[^}]*min-width:\s*960px/)
  assert.match(tableSource, /\.seg-frame-table th:nth-child\(2\), \.seg-frame-table td:nth-child\(2\)\s*\{[^}]*min-width:\s*8rem/)
  assert.match(tableSource, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.seg-frame-table-wrap\s*\{\s*display:\s*none;/)
  assert.match(mobileSource, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.seg-frame-mobile-cards\s*\{\s*display:\s*grid;/)
  assert.match(mobileSource, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.seg-frame-mobile-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
  assert.match(editorSource, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.seg-frame-globals\s*\{\s*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
  assert.match(editorSource, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.seg-frame-globals \.seg-frame-wide\s*\{\s*grid-column:\s*span 2;/)
  assert.match(mobileSource, /@media\s*\(max-width:\s*720px\)[\s\S]*?\.seg-frame-mobile-card input\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*0;/)
})

test('SSR：有本机覆盖时显示「生效中」，帧位回填为覆盖值而非 data 原值', async t => {
  const server = await ssrServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue')
  const skill = { id: 'z13', name: '重斩·终夜伤害', hits: [135.2, 262.43] }
  const html = await renderToString(createSSRApp({ render: () => h(Editor, { chr: 'zan', skill, override: { segments: videoTable() } }) }))
  assert.match(html, /本机覆盖生效中/)
  assert.doesNotMatch(html, /data-seg-frame-blank/)
  assert.match(html, /value="9"/)
  assert.match(html, /value="30"/)
  assert.match(html, /value="60"/)
})

test('SSR：行检查器对所有有 hits 的技能都给「编辑技能帧表」入口，无 hits 不给；有覆盖时给恢复默认', async t => {
  const server = await ssrServer(t)
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  const render = (skill, extra = {}) => renderToString(createSSRApp({ render: () => h(Drawer, {
    row: { rowIndex: 0, chr: 'fei', skill: skill.id, t: 1, direct: 0, spectroApplications: [], hits: [] },
    names: new Map([['fei', '菲比']]), selectedHit: 0, skill, showShaoguangSummary: false,
    followUp: null, followUpKind: '', unknownGroup: null, followUpSummary: null, applySegment: () => true,
    ...extra,
  }) }))
  const plain = await render(bareSkill())
  assert.match(plain, /data-seg-frame-toggle/)
  assert.match(plain, /编辑技能帧表/)
  assert.match(plain, /使用 data 原始帧表/)
  assert.doesNotMatch(plain, /data-seg-frame-reset/)
  const withOverride = await render(bareSkill(), {
    segmentOverrides: { 'fei|a01': { segments: videoTable() } },
    resetSegmentOverride: () => '',
  })
  assert.match(withOverride, /已保存本机帧表/)
  assert.match(withOverride, /data-seg-frame-reset/)
  assert.match(withOverride, /恢复默认帧表/)
  // 没有 hits 的技能（进战/事件/无倍率）不出入口
  const none = await render({ id: 'x1', name: '无伤害', hits: [] })
  assert.doesNotMatch(none, /data-seg-frame-toggle/)
})

test('客户端：编辑帧位后「保存并重算」把整份帧表交给 save；取消校准后明确提示不会生效', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue.test-client.js')
  const calls = []
  const find = mountComponent(t, Editor, {
    chr: 'zan', skill: { id: 'z13', name: '重斩·终夜伤害', hits: [135.2, 262.43] },
    override: { segments: videoTable() },
    save: (chr, code, segments) => { calls.push({ chr, code, segments }); return '' },
  })
  const stepRow = collectAll(find).filter(node => node.props?.['data-seg-step'] !== undefined)[1]
  const inputs = walk(stepRow).filter(node => node.tag === 'input')
  inputs[2].props.onChange({ target: { value: '36' } })   // damageFrame 30 → 36
  await nextTick()
  buttonByText(collectAll(find), '保存并重算').props.onClick()
  await nextTick()
  assert.equal(calls.length, 1)
  assert.equal(calls[0].chr, 'zan')
  assert.equal(calls[0].code, 'z13')
  assert.equal(calls[0].segments.steps[1].damageFrame, 36)
  assert.equal(calls[0].segments.steps[0].damageFrame, 9, '未改动的段原样带出')
  assert.equal(statusText(collectAll(find)), '已保存本地帧表并重算')
  // 取消校准后再保存：同一条通路，但提示必须写清「不会参与计算」
  collectAll(find).find(node => node.tag === 'input' && node.props.type === 'checkbox')
    .props.onChange({ target: { checked: false } })
  await nextTick()
  buttonByText(collectAll(find), '保存并重算').props.onClick()
  await nextTick()
  assert.equal(calls.length, 2)
  assert.equal(calls[1].segments.calibrated, false)
  assert.match(statusText(collectAll(find)), /未校准，不会参与计算/)
})

test('客户端：非法帧表实时列错误并硬拦保存（save 一次都不许调）', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue.test-client.js')
  let saved = 0
  const find = mountComponent(t, Editor, { chr: 'zan', skill: { id: 'z13', name: '重斩·终夜伤害', hits: [135.2, 262.43] }, override: { segments: videoTable() }, save: () => { saved++; return '' } })
  const stepRow = collectAll(find).filter(node => node.props?.['data-seg-step'] !== undefined)[1]
  const inputs = walk(stepRow).filter(node => node.tag === 'input')
  inputs[2].props.onChange({ target: { value: '5' } })   // 第 2 段 damageFrame 5 < 第 1 段 endFrame 24
  await nextTick()
  let nodes = collectAll(find)
  const errorBox = nodes.find(node => node.props?.['data-seg-frame-errors'] !== undefined)
  assert.ok(errorBox, '非法帧表必须实时列出错误')
  assert.match(texts(errorBox).join(' '), /重叠|damageFrame 必须严格大于上一段/)
  const button = buttonByText(nodes, '保存并重算')
  assert.equal(button.props.disabled, true)
  button.props.onClick()
  await nextTick()
  assert.equal(saved, 0, '非法帧表不许调 save')
  assert.match(statusText(collectAll(find)), /无法保存/)
})

test('客户端：恢复默认调 reset 并给出「重新读取 data」提示', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue.test-client.js')
  const calls = []
  const find = mountComponent(t, Editor, { chr: 'zan', skill: { id: 'z13', name: '重斩', hits: [135.2, 262.43] }, override: { segments: videoTable() }, reset: (chr, code) => { calls.push([chr, code]); return '' } })
  buttonByText(collectAll(find), '恢复默认').props.onClick()
  await nextTick()
  assert.deepEqual(calls, [['zan', 'z13']])
  assert.match(statusText(collectAll(find)), /已恢复默认/)
})

test('客户端：导入当前帧表 JSON 回填草稿；导入全部调 importAll 并报条数', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue.test-client.js')
  const imported = []
  const find = mountComponent(t, Editor, {
    chr: 'fei', skill: bareSkill(),
    importAll: text => { imported.push(text); return { count: 2, replaced: 1 } },
  })
  const payload = encodeFrameTable('fei', 'a01', videoTable())
  const fileInput = () => collectAll(find).find(node => node.tag === 'input' && node.props.type === 'file')
  await fileInput().props.onChange({ currentTarget: { files: [{ text: async () => payload }], value: '' } })
  await nextTick()
  assert.match(statusText(collectAll(find)), /已导入当前帧表/)
  const stepRows = collectAll(find).filter(node => node.props?.['data-seg-step'] !== undefined)
  assert.equal(walk(stepRows[0]).filter(node => node.tag === 'input')[2].props.value, 9)
  // 全部导入：点按钮 → 同一 file input 的 onChange 走 importAll 分支
  buttonByText(collectAll(find), '导入全部本地帧表').props.onClick()
  await nextTick()
  await fileInput().props.onChange({ currentTarget: { files: [{ text: async () => '{"schema":"x"}' }], value: '' } })
  await nextTick()
  assert.deepEqual(imported, ['{"schema":"x"}'])
  assert.match(statusText(collectAll(find)), /已导入 2 条本地帧表（覆盖同键 1 条）/)
})

test('客户端：清空全部本机帧表覆盖走 clearAll，并显示成功或失败', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue.test-client.js')
  const calls = []
  let failure = ''
  const find = mountComponent(t, Editor, {
    chr: 'fei', skill: bareSkill(),
    clearAll: () => { calls.push(1); return failure },
  })
  buttonByText(collectAll(find), '清空全部本机帧表覆盖').props.onClick()
  await nextTick()
  assert.equal(calls.length, 1)
  assert.match(statusText(collectAll(find)), /已清空全部本机帧表覆盖并重算/)
  failure = '本地存储不可用'
  buttonByText(collectAll(find), '清空全部本机帧表覆盖').props.onClick()
  await nextTick()
  assert.equal(calls.length, 2)
  assert.equal(statusText(collectAll(find)), '本地存储不可用')
})

test('客户端：导出当前帧表 / 导出全部都产出 JSON 文本（浏览器下载通路跑通）', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentFrameEditor.vue.test-client.js')
  const downloaded = []
  const origin = { createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL, document: globalThis.document }
  URL.createObjectURL = blob => { downloaded.push(blob); return 'blob:test' }
  URL.revokeObjectURL = () => {}
  globalThis.document = { createElement: () => ({ click() {}, remove() {} }), body: { append() {} } }
  t.after(() => {
    URL.createObjectURL = origin.createObjectURL
    URL.revokeObjectURL = origin.revokeObjectURL
    if (origin.document === undefined) delete globalThis.document
    else globalThis.document = origin.document
  })
  const find = mountComponent(t, Editor, {
    chr: 'fei', skill: bareSkill(), override: { segments: videoTable() },
    exportAll: () => '{"schema":"ww-skill-segment-overrides/1","overrides":{}}',
  })
  buttonByText(collectAll(find), '导出当前帧表 JSON').props.onClick()
  buttonByText(collectAll(find), '导出全部本地帧表').props.onClick()
  await nextTick()
  assert.equal(downloaded.length, 2)
  const first = JSON.parse(await downloaded[0].text())
  assert.equal(first.schema, 'ww-skill-segment/1')
  assert.deepEqual([first.chr, first.code], ['fei', 'a01'])
  assert.equal(first.segments.steps[1].damageFrame, 30)
  assert.deepEqual([downloaded[1].type], ['application/json'])
  assert.match(statusText(collectAll(find)), /已导出全部本地帧表/)
})

test('源码纪律与接线：编辑器不提供修改 hits 倍率的控件，清空/导入走 App 事务入口', () => {
  const editorSource = readFileSync(new URL('../src/rotation/SkillSegmentFrameEditor.vue', import.meta.url), 'utf8')
  const source = readFileSync(new URL('../src/rotation/SkillSegmentFrameTable.vue', import.meta.url), 'utf8')
  const appSource = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8')
  const rotationSource = readFileSync(new URL('../src/rotation/RotationView.vue', import.meta.url), 'utf8')
  const drawerSource = readFileSync(new URL('../src/rotation/RowBreakdownDrawer.vue', import.meta.url), 'utf8')
  assert.match(editorSource, /倍率与协同标记只读/)
  // 倍率列是纯文本单元格（不是 input），也没有任何写入倍率的分支
  assert.match(source, /data-seg-mult>\{\{ multiplier\(step\) \}\}/)
  assert.doesNotMatch(source, /data-seg-mult[^>]*<input/)
  assert.match(appSource, /segmentOverrides\.save\(chr, code, segments, validateSegmentOverrides\)/)
  assert.match(appSource, /segmentOverrides\.importAll\(text, validateSegmentOverrides\)/)
  assert.match(appSource, /segmentOverrides\.clear\(validateSegmentOverrides\)/)
  assert.match(appSource, /SkillSegmentOverrideDiagnostics/)
  assert.match(appSource, /:clear-segment-overrides="clearSegmentOverrides"/)
  assert.match(rotationSource, /:clear-segment-overrides="clearSegmentOverrides"/)
  assert.match(drawerSource, /:clear-all="clearSegmentOverrides"/)
})