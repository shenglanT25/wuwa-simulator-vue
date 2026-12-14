import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { parse } from 'postcss'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'

// 用生产组件实际渲染，模板里仅出现组件名不能证明输入框已注册。
test('手机卡片和桌面表格都渲染带格式化时间的可编辑输入框', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: RotationView } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const props = {
    rows: [{ key: 'row-1', rowIndex: 0, t: 0.18, chr: 'fei', skill: 'r1', direct: 0, hitCount: 0 }],
    names: new Map(), members: [{ key: 'fei', name: '菲比', skills: [{ id: 'r1', name: '解放伤害', group: '解放分支' }] }], result: { rows: [], direct: 0, effect: 0 },
    timing: { mode: 'countup' },
  }
  let desktop = false
  const previousMatchMedia = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: desktop })
  t.after(() => {
    if (previousMatchMedia === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = previousMatchMedia
  })
  for (desktop of [false, true]) {
    const app = createSSRApp(RotationView, props)
    const warnings = []
    app.config.warnHandler = message => warnings.push(message)
    const html = await renderToString(app)
    assert.match(html, desktop ? /<table[^>]*class="rotation-table"/ : /<ol[^>]*class="rotation-cards"/)
    const input = html.match(/<input\b[^>]*aria-label="第 1 步时间（秒）"[^>]*>/)?.[0]
    assert.ok(input, `秒数应渲染为真实输入框：${desktop ? '桌面' : '手机'}；${warnings.join('；')}`)
    assert.match(input, /\btype="text"/)
    assert.match(input, /\binputmode="decimal"/)
    assert.match(input, /\bvalue="0\.2s"/)
    assert.doesNotMatch(input, /\s(?:readonly|disabled)\b/)
    if (!desktop) assert.match(html, /<strong><span class="axis-kind is-skill">技能<\/span> · fei · r1<\/strong><small>解放分支 · 解放伤害<\/small>/, '技能说明独立一行完整渲染，不与代码挤占同一行')
  }
})

test('只在窄屏隐藏快捷技能，角色、全部技能和追加入口保留', async t => {
  const css = parse(readFileSync(new URL('../src/rotation/quickAxisBar.css', import.meta.url), 'utf8'))
  const hidden = []
  css.walkDecls('display', decl => {
    if (decl.value === 'none') hidden.push([decl.parent.selector, decl.parent.parent.params])
  })
  assert.deepEqual(hidden, [
    ['.quick-axis-locate-last', '(min-width: 1024px)'],
    ['.quick-axis-skills', '(max-width: 1023px)'],
  ])

  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: QuickAxisBar } = await server.ssrLoadModule('/src/rotation/QuickAxisBar.vue')
  const skills = Array.from({ length: 5 }, (_, i) => ({ id: `a0${i + 1}`, type: '普攻' }))
  const html = await renderToString(createSSRApp(QuickAxisBar, {
    members: [{ key: 'fei', name: '菲比', skills }], latest: { label: '第 2 步' },
  }))
  const select = html.match(/<select[^>]*aria-label="全部技能"[^>]*>[\s\S]*?<\/select>/)?.[0]
  assert.ok(select)
  for (const { id } of skills) assert.ok(select.includes(`value="${id}"`))
  assert.equal((html.match(/\bdata-quick="[1-4]"/g) ?? []).length, 4)
  assert.match(html, /aria-label="排轴角色"/)
  assert.match(html, />追加<\/button>/)
  assert.match(html, />定位新增行<\/button>/)
  const render = hasRows => renderToString(createSSRApp(QuickAxisBar, { members: [], hasRows }))
  assert.match(await render(true), /class="[^"]*\bquick-axis-locate-last\b[^"]*"[^>]*>定位最后一行<\/button>/)
  assert.doesNotMatch(await render(false), /定位最后一行|定位新增行/)
})