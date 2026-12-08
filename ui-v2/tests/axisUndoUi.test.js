import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { nextTick } from 'vue'
import test from 'node:test'
import { componentServer, mountComponent } from './helpers/componentHost.js'

function textOf(node) {
  return (node?.text ?? '') + (node?.children ?? []).map(textOf).join('')
}
async function load(server, path) {
  return (await server.ssrLoadModule(`/src/rotation/${path}.vue.test-client.js`)).default
}

test('时间轴显示循环复制预览、明确总份数文案、轴结构分段与防连点禁用', async t => {
  const server = await componentServer(t)
  const View = await load(server, 'AxisTimingBar')
  const rows = [{ t: 0 }, { t: 0.4 }, { t: 0.8 }, { t: 2 }, { t: 2.2 }, { t: 2.6 }, { t: 3 }, { t: 3.6 }, { t: 4 }, { t: 4.4 }]
  const copied = []
  const find = mountComponent(t, View, {
    timing: { startup: { start: 0, end: 0.2 }, loop: { start: 0, end: 1 }, copies: 3, gap: 0.2,
      loopSegments: [{ start: 2.2, end: 3.2 }, { start: 3.4, end: 4.4 }] }, idealEnd: 4.4, rows, copying: true,
    onCopyLoop: value => copied.push(value),
  })
  const all = textOf(find(node => node.tag === 'section'))
  assert.match(all, /循环总份数（含原段）/)
  assert.match(all, /循环区间 0–1 秒/)
  assert.match(all, /当前总份数（含原段）3/)
  assert.match(all, /将新增 2 份 \/ 6 行/)
  assert.match(all, /追加时间 4\.6–6\.6 秒/)
  assert.match(all, /复制后轴末 6\.6 秒/)
  for (const band of ['startup', 'loop-original', 'copy-1', 'copy-2']) {
    assert.ok(find(node => node.props?.['data-band'] === band), band)
  }
  const copyButton = find(node => node.tag === 'button' && textOf(node).includes('复制成功'))
  assert.equal(copyButton.props.disabled, true)
  assert.equal(copied.length, 0)
  await nextTick()
})

test('输出轴工具栏撤回/重做按钮展示操作 label，批量条显示已选步数', async t => {
  const server = await componentServer(t)
  const View = await load(server, 'AxisToolbar')
  const events = []
  const find = mountComponent(t, View, {
    count: 5, timing: {}, idealEnd: 2, currentRows: [],
    canUndo: true, canRedo: true, undoLabel: '循环复制', redoLabel: '批量删除 2 步',
    batchMode: true, selectedCount: 5, allSelected: true, hasSelection: true,
    onUndo: () => events.push('undo'), onRedo: () => events.push('redo'), onSelectAll: value => events.push(`selectAll:${value}`),
  })
  const undo = find(node => node.tag === 'button' && textOf(node) === '撤回')
  const redo = find(node => node.tag === 'button' && textOf(node) === '重做')
  assert.equal(undo.props.title, '撤回：循环复制')
  assert.equal(redo.props.title, '重做：批量删除 2 步')
  undo.props.onClick()
  redo.props.onClick()
  assert.deepEqual(events, ['undo', 'redo'])
  assert.match(textOf(find(node => node.props?.['aria-label'] === '批量选择')), /已选 5 步/)
  find(node => node.tag === 'button' && textOf(node) === '取消全选').props.onClick()
  assert.deepEqual(events, ['undo', 'redo', 'selectAll:false'])
})

test('轴工具条按行操作与循环时间轴分组，复制段删除只出现在行操作', async t => {
  const server = await componentServer(t)
  const View = await load(server, 'AxisToolbar')
  const events = []
  const find = mountComponent(t, View, {
    count: 2, timing: { loopSegments: [{ start: 3, end: 5 }] }, idealEnd: 5,
    currentRows: [{ t: 3 }, { t: 5 }], canUndo: false, canRedo: false,
    onDeleteSegment: index => events.push(`delete:${index}`), onMarker: () => events.push('marker'),
  })
  assert.deepEqual(find(node => node.tag === 'div' && node.props?.['aria-label'] === '轴主操作').children
    .filter(node => node.tag === 'button').map(textOf), ['撤回', '重做', '按时间排序'])
  const groups = find(node => node.tag === 'div' && node.props.class === 'axis-toolbar').children.filter(node => node.tag === 'details')
  assert.deepEqual(groups.map(group => group.children.find(node => node.tag === 'summary').text), ['行操作', '循环与时间轴'])
  assert.match(textOf(groups[0]), /按行复制/)
  assert.match(textOf(groups[0]), /批量选择／删除/)
  assert.match(textOf(groups[0]), /删除复制段 1（1 行）/)
  assert.match(textOf(groups[1]), /末尾加进战标记/)
  assert.doesNotMatch(textOf(groups[1]), /删除复制段/)
  const toolbarSource = readFileSync(new URL('../src/rotation/AxisToolbar.vue', import.meta.url), 'utf8')
  assert.match(toolbarSource, /:show-copy-segments="false"/, '时间轴组只显示复制段，不提供删除入口')
  find(node => node.tag === 'button' && node.props?.['aria-label'] === '删除复制段 1').props.onClick()
  find(node => node.tag === 'button' && textOf(node) === '末尾加进战标记').props.onClick()
  assert.deepEqual(events, ['delete:0', 'marker'])
})

test('复制成功提示提供撤回本次复制按钮', async t => {
  const server = await componentServer(t)
  const View = await load(server, 'AxisCopyNotice')
  let undone = 0
  const find = mountComponent(t, View, { notice: '已复制 3 份循环段，新增 6 行，轴末 2 → 3.4 秒', onUndo: () => { undone++ } })
  const status = find(node => node.props?.role === 'status')
  assert.match(textOf(status), /已复制 3 份循环段，新增 6 行，轴末 2 → 3\.4 秒/)
  const button = find(node => node.tag === 'button' && textOf(node) === '撤回本次复制')
  button.props.onClick()
  assert.equal(undone, 1)
})
