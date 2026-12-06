import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { parse } from 'postcss'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'

function media(t, matches) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', {
    configurable: true,
    value: () => ({ matches, addEventListener() {}, removeEventListener() {} }),
  })
  t.after(() => previous ? Object.defineProperty(globalThis, 'matchMedia', previous) : delete globalThis.matchMedia)
}

async function component(t) {
  const server = await componentServer(t)
  return server.ssrLoadModule('/src/rotation/BuffLaneOverlay.vue.test-client.js')
}

const baseProps = {
  offsetOf: rowIdx => 48 + rowIdx * 48,
  totalHeight: 960,
  duration: 10,
  sourceNames: {},
}

test('同名来源技能合并同列，点击保留每个窗口精确 sourceRowIdx 与 buff id', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [
    { key: 'source-a', sourceRowIdx: 2, windows: [{ start: 1, end: 3, buffId: 'buff-a', buffName: '增益甲' }] },
    { key: 'source-b', sourceRowIdx: 5, windows: [{ start: 4, end: 6, buffId: 'buff-b', buffName: '增益乙' }] },
  ]
  const sourceNames = new Map([[2, '同名技能'], [5, '同名技能']])
  const html = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes, sourceNames }))
  assert.equal((html.match(/class="buff-lane-column"/g) ?? []).length, 1, '同名来源必须只画一列')
  assert.match(html, /data-lane-key="source-a"/)
  assert.equal((html.match(/class="buff-window"/g) ?? []).length, 2)

  const selected = []
  const find = mountComponent(t, Overlay, { ...baseProps, lanes, sourceNames, onSelect: value => selected.push(value) })
  const second = find(node => node.props['data-source-row-index'] === 5)
  assert.ok(second, '第二个来源行的窗口必须真实挂载')
  second.props.onClick({ stopPropagation() {} })
  assert.deepEqual(selected, [{
    sourceRowIdx: 5,
    buffId: 'buff-b',
    buffName: '增益乙',
    sourceName: '同名技能',
    start: 4,
    end: 6,
  }])
})

test('不同来源按输入顺序右排，列头保留可识别身份', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [
    { key: 'alpha', sourceName: '阿尔法', color: '#f00', windows: [{ start: 0, end: 2, buffId: 'a' }] },
    { key: 'beta', sourceName: '贝塔', color: '#0f0', windows: [{ start: 3, end: 5, buffId: 'b' }] },
  ]
  const html = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes }))
  const columns = [...html.matchAll(/data-lane-key="([^"]+)"/g)].map(match => match[1])
  assert.deepEqual(columns, ['alpha', 'beta'])
  assert.match(html, /--lane-index:0/)
  assert.match(html, /--lane-index:1/)
  assert.match(html, /aria-label="展开来源：阿尔法"/)
  assert.match(html, /aria-label="展开来源：贝塔"/)
  assert.match(html, /--lane-color:#f00/)
  assert.match(html, /class="buff-window-dot"/)
  assert.match(html, /class="buff-window-line"/)
})

test('同列重叠窗口向下错层，时间不重叠的窗口仍对齐来源行', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [{
    key: 'one', sourceName: '同源', windows: [
      { start: 1, end: 3, buffId: 'first' },
      { start: 2, end: 4, buffId: 'overlap' },
      { start: 6, end: 7, buffId: 'separate' },
    ],
  }]
  const find = mountComponent(t, Overlay, { ...baseProps, lanes })
  const first = find(node => node.props['data-buff-id'] === 'first')
  assert.equal(first.props.style.left, '12px')
  assert.equal(first.props.style.width, '24px')
  const topOf = id => find(node => node.props['data-buff-id'] === id).props.style.top
  assert.equal(topOf('first'), '18px')
  assert.equal(topOf('overlap'), '30px', '重叠窗口必须让出点击区域')
  assert.equal(topOf('separate'), '18px', '不重叠窗口不能无故错位')
})

test('列头按钮切换紧凑/展开宽度，并同步窗口点击高度', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [{ key: 'one', sourceName: '来源技能', windows: [{ start: 1, end: 2, buffId: 'buff' }] }]
  const compact = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes, expanded: false }))
  const expanded = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes, expanded: true }))
  assert.match(compact, /width:144px/)
  assert.match(compact, /height:8px/)
  assert.doesNotMatch(compact, /class="[^"]*is-expanded/)
  assert.match(expanded, /class="[^"]*is-expanded/)
  assert.match(expanded, /width:240px/)
  assert.match(expanded, /height:14px/)
  assert.match(expanded, /来源技能/)

  const toggles = []
  const find = mountComponent(t, Overlay, { ...baseProps, lanes, expanded: false, onToggle: (...args) => toggles.push(args) })
  const button = find(node => node.props['aria-label'] === '展开来源：来源技能')
  button.props.onClick({ stopPropagation() {} })
  assert.deepEqual(toggles, [[true, 'one']])
})

test('390px 不渲染像素列，CSS 同时保证手机默认隐藏', async t => {
  media(t, false)
  const { default: Overlay } = await component(t)
  const lanes = [{ key: 'one', sourceName: '来源技能', windows: [{ start: 1, end: 2, buffId: 'buff' }] }]
  const html = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes }))
  assert.doesNotMatch(html, /buff-lane-overlay|buff-lane-column|buff-window/)

  const css = parse(readFileSync(new URL('../src/rotation/buffLaneOverlay.css', import.meta.url), 'utf8'))
  let hidden = false
  css.walkAtRules('media', rule => {
    if (rule.params !== '(max-width: 1023px)') return
    rule.walkDecls('display', decl => {
      if (decl.value === 'none' && decl.parent.selector.includes('.buff-lane-overlay')) hidden = true
    })
  })
  assert.equal(hidden, true, '移动端必须有 CSS 隐藏兜底')
})
