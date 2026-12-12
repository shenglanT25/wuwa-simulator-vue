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
  offsetOf: rowIdx => rowIdx * 48,
  offsetAtTime: time => time * 48,
  totalHeight: 480,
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

test('不同来源技能按输入顺序右排，竖线有颜色、起点圆点和结束端线', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [
    { key: 'alpha', sourceName: '阿尔法', color: '#f00', windows: [{ start: 0, end: 2, buffId: 'a' }] },
    { key: 'beta', sourceName: '贝塔', color: '#0f0', windows: [{ start: 3, end: 5, buffId: 'b' }] },
  ]
  const sourceNames = new Map([[0, '映射名甲'], [1, '映射名乙']])
  const html = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes, sourceNames }))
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

test('Buff 窗口从来源行竖直延伸到结束时间，超末行钳制到 totalHeight', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [{
    key: 'one', sourceName: '来源技能', windows: [
      { start: 1, end: 3, sourceRowIdx: 1, buffId: 'normal' },
      { start: 1, end: 99, sourceRowIdx: 1, buffId: 'clamped' },
    ],
  }]
  const find = mountComponent(t, Overlay, { ...baseProps, lanes })
  const normal = find(node => node.props['data-buff-id'] === 'normal')
  assert.equal(normal.props.style.top, '18px', '起点=来源行 48px − 列头 30px')
  assert.equal(normal.props.style.height, '96px', '终点=结束时间 3s 映射的 144px')
  assert.equal(normal.props.style.width, '8px')
  const clamped = find(node => node.props['data-buff-id'] === 'clamped')
  assert.equal(clamped.props.style.height, '432px', '结束超过末行时必须钳制到 480px')
})

test('同来源重叠 Buff 只在列内左右分配子轨，不新增来源列', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [{
    key: 'one', sourceName: '同源', windows: [
      { start: 0, end: 5, sourceRowIdx: 0, buffId: 'first' },
      { start: 2, end: 6, sourceRowIdx: 2, buffId: 'overlap' },
      { start: 6, end: 7, sourceRowIdx: 6, buffId: 'separate' },
    ],
  }]
  const html = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes }))
  assert.equal((html.match(/class="buff-lane-column"/g) ?? []).length, 1)
  const find = mountComponent(t, Overlay, { ...baseProps, lanes })
  const line = id => find(node => node.props['data-buff-id'] === id)
  assert.equal(line('first').props.style.left, '12px')
  assert.equal(line('first').props['data-subtrack'], 0)
  assert.equal(line('overlap').props.style.left, '24px')
  assert.equal(line('overlap').props['data-subtrack'], 1)
  assert.equal(line('separate').props.style.left, '12px', '时间不重叠可复用子轨')
  assert.equal(line('separate').props['data-subtrack'], 0)
})

test('列头按钮切换紧凑/展开宽度，并同步竖线点击宽度', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [{ key: 'one', sourceName: '来源技能', windows: [{ start: 1, end: 2, sourceRowIdx: 1, buffId: 'buff' }] }]
  const compact = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes, expanded: false }))
  const expanded = await renderToString(createSSRApp(Overlay, { ...baseProps, lanes, expanded: true }))
  assert.match(compact, /width:144px/)
  assert.match(compact, /width:8px/)
  assert.doesNotMatch(compact, /class="[^"]*is-expanded/)
  assert.match(expanded, /class="[^"]*is-expanded/)
  assert.match(expanded, /width:240px/)
  assert.match(expanded, /width:14px/)
  assert.match(expanded, /来源技能/)

  const toggles = []
  const find = mountComponent(t, Overlay, { ...baseProps, lanes, expanded: false, onToggle: (...args) => toggles.push(args) })
  const button = find(node => node.props['aria-label'] === '展开来源：来源技能')
  button.props.onClick({ stopPropagation() {} })
  assert.deepEqual(toggles, [[true, 'one']])
})

test('null 来源保持 null，按时间画线且点击不产生伪行号', async t => {
  media(t, true)
  const { default: Overlay } = await component(t)
  const lanes = [{
    key: 'unknown',
    sourceRowIdx: null,
    windows: [{ start: 2, end: 4, sourceRowIdx: null, buffId: 'unknown-buff', buffName: '未知增益' }],
  }]
  const offsetCalls = []
  const props = {
    ...baseProps,
    lanes,
    offsetOf: rowIdx => {
      offsetCalls.push(rowIdx)
      return rowIdx * 48
    },
  }
  const html = await renderToString(createSSRApp(Overlay, props))
  assert.match(html, /来源不明/)
  assert.doesNotMatch(html, /data-source-row-index=/, 'null 来源不能落成任何数字行号')

  const selected = []
  const find = mountComponent(t, Overlay, { ...props, onSelect: value => selected.push(value) })
  const line = find(node => node.props['data-buff-id'] === 'unknown-buff')
  assert.ok(line)
  assert.equal(line.props['data-source-row-index'] == null, true)
  assert.equal(line.props.style.top, '66px', 'null 来源起点回退到 offsetAtTime(2)')
  assert.equal(line.props.style.height, '96px', '终点仍按 offsetAtTime(4) 绘制')
  line.props.onClick({ stopPropagation() {} })
  assert.deepEqual(selected, [{
    sourceRowIdx: null,
    buffId: 'unknown-buff',
    buffName: '未知增益',
    sourceName: '来源不明',
    start: 2,
    end: 4,
  }])
  assert.deepEqual(offsetCalls, [], 'null 来源不得调用 offsetOf 伪造轴行')
})

test('RotationView 把来源行下标换成展示下标：有派生小行时竖线仍从来源行起画', async t => {
  media(t, true)
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const member = { key: 'fei', name: '菲比', skills: [{ id: 'a01', name: '普攻', group: '普攻' }] }
  const rows = [
    { key: 'r0', rowIndex: 0, t: 0, chr: 'fei', skill: 'a01', direct: 10, hitCount: 1 },
    { key: 'r1', rowIndex: 1, t: 1, chr: 'fei', skill: 'a01', direct: 20, hitCount: 1 },
  ]
  const result = {
    rows: [{ hitIndexes: [0] }, { hitIndexes: [2] }], direct: 30, effect: 0, total: 30, duration: 10,
    hits: [
      { idx: 0, t: 0, dmg: 10, rowIdx: 0 },
      { idx: 1, t: 0, dmg: 0.5 },
      { idx: 2, t: 1, dmg: 20, rowIdx: 1 },
    ],
    // 派生小行挂在第 1 行（rowIndex 0）⇒ 展示列表 = 行0 / 派生 / 行1
    autoSources: [[1, 0, 'auto']],
    buffWindowHistory: [{
      id: 'b1', name: '增益甲', start: 1, end: 5, sourceRowIdx: 1, sourceKind: 'skill',
      sourceChr: '菲比', sourceChrKey: 'fei', sourceSkillId: 'a01', sequence: 1,
    }],
  }
  const html = await renderToString(createSSRApp(View, {
    rows, names: new Map([['fei', '菲比']]), members: [member], result, rotation: {},
    timing: {}, timerDisplay: at => at, timerToActual: at => at,
  }))
  const win = html.match(/<button[^>]*class="buff-window"[^>]*>/)?.[0]
  assert.ok(win, '泳道竖线必须渲染')
  assert.match(win, /data-source-row-index="1"/)
  // 展示偏移：行0 48 + 派生 30 + 行1 ⇒ 78；列头 30 ⇒ top 48。裸传行号会算成 48−30＝18（画到上一行）。
  assert.match(win, /top:\s*48px/)
  assert.doesNotMatch(win, /top:\s*18px/)
})

test('桌面轴表与泳道共用横向滚动，不再被 max-content 撑出视口', () => {
  const overlayCss = parse(readFileSync(new URL('../src/rotation/buffLaneOverlay.css', import.meta.url), 'utf8'))
  const rotationCss = parse(readFileSync(new URL('../src/rotation/rotation.css', import.meta.url), 'utf8'))
  let laneMinWidth = null
  let tableFlex = null
  let tableMinWidth = null
  let viewportOverflow = null
  overlayCss.walkRules(rule => {
    if (rule.selector === '.rotation-desktop-lanes') laneMinWidth = rule.nodes.find(node => node.prop === 'min-width')?.value
    if (rule.selector === '.rotation-desktop-lanes > .rotation-table') tableFlex = rule.nodes.find(node => node.prop === 'flex')?.value
  })
  rotationCss.walkAtRules('media', rule => {
    if (rule.params !== '(min-width: 1024px)') return
    rule.walkRules(inner => {
      if (inner.selector === '.rotation-table') tableMinWidth = inner.nodes.find(node => node.prop === 'min-width')?.value
      if (inner.selector === '.rotation-viewport') viewportOverflow = inner.nodes.find(node => node.prop === 'overflow-x')?.value
    })
  })
  assert.equal(laneMinWidth, '0', '泳道容器不得按 max-content 无限撑宽')
  assert.equal(tableFlex, '1 1 auto', '轴表占剩余宽度，泳道保持自身固定宽度')
  assert.equal(tableMinWidth, '80rem', '技能列保留足够宽度，窄桌面通过横向滚动查看泳道')
  assert.equal(viewportOverflow, 'auto', '轴表与泳道必须共享同一个横向滚动视口')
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
