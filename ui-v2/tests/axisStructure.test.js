import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { parse } from 'postcss'
import { deriveCopySegments, syncAxisStructure, openStepRangeError, deleteOpenStepRange, deleteCopySegment } from '../src/rotation/axisStructure.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const timing = { loop: { start: 0, end: 10 }, loopSegments: [{ start: 20, end: 30 }, { start: 10, end: 20 }] }
const input = { rows: [{ t: 12 }, { t: 15 }, { t: 18 }, { t: 22 }, { t: 25 }], axisTiming: timing }
function textOf(node) { return (node?.text ?? '') + (node?.children ?? []).map(textOf).join('') }

test('复制段按实际起点排序重编号，时间与行数取自剩余行而非名义区间', () => {
  const segments = deriveCopySegments(input.rows, timing)
  assert.deepEqual(segments.map(({ start, end, rowCount, index }) => ({ start, end, rowCount, index })), [
    { start: 12, end: 18, rowCount: 3, index: 0 },
    { start: 22, end: 25, rowCount: 2, index: 1 },
  ])
  assert.ok(segments.every(segment => segment.start >= 10 && segment.end <= 30), '不能把名义端点当成实际像素条端点')
})

test('空复制段自动消失，部分删除收缩且同步写回元数据', () => {
  assert.deepEqual(deriveCopySegments([{ t: 12 }, { t: 18 }], timing).map(item => [item.start, item.end, item.rowCount]), [[12, 18, 2]])
  const next = syncAxisStructure(input, [{ t: 15 }, { t: 18 }])
  assert.deepEqual(next.axisTiming.loopSegments, [{ start: 15, end: 18, rowCount: 2 }])
  assert.deepEqual(syncAxisStructure(input, [{ t: 2 }]).axisTiming.loopSegments, [])
  assert.deepEqual(input.axisTiming.loopSegments, timing.loopSegments, '同步不修改原 input')
})

test('点击删除复制段原子移除全部实际行与对应元数据，撤回完整恢复', () => {
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_jin'), true, team.error.value)
  let commits = 0
  const rotation = createRotationStore({ ...team, replaceAxis: (...args) => { commits++; return team.replaceAxis(...args) } })
  const before = structuredClone(team.current.value.input)
  const copied = rotation.copyLoop({ ...before.axisTiming, loop: { start: 0, end: 1 }, copies: 3, gap: 0.2 })
  assert.equal(copied.ok, true, copied.error)
  commits = 0
  const withCopies = structuredClone(team.current.value.input)
  const segment = deriveCopySegments(withCopies.rows, withCopies.axisTiming)[0]
  const deletedTimes = withCopies.rows.filter(row => row.t >= segment.start && row.t <= segment.end).map(row => row.t)
  assert.ok(deletedTimes.length > 0)
  assert.equal(rotation.deleteSegment(0), true, team.error.value)
  assert.equal(commits, 1, '删段只提交一次 replaceAxis')
  assert.equal(team.undoLabel.value, `删除复制段 1（${segment.rowCount} 步）`)
  assert.equal(team.current.value.input.axisTiming.loopSegments.length, 1)
  assert.ok(team.current.value.input.rows.every(row => !deletedTimes.includes(row.t)))
  assert.equal(team.undo(), true)
  assert.deepEqual(team.current.value.input.rows, withCopies.rows)
  assert.deepEqual(team.current.value.input.axisTiming, withCopies.axisTiming)
  assert.equal(team.redo(), true)
  assert.equal(team.current.value.input.axisTiming.loopSegments.length, 1)
})

test('普通批量删除也收缩复制段元数据，撤一次恢复行与段', () => {
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_jin'), true, team.error.value)
  const rotation = createRotationStore(team)
  const before = structuredClone(team.current.value.input)
  assert.equal(rotation.copyLoop({ ...before.axisTiming, loop: { start: 0, end: 1 }, copies: 3, gap: 0.2 }).ok, true)
  const withCopies = structuredClone(team.current.value.input)
  const segment = deriveCopySegments(withCopies.rows, withCopies.axisTiming)[0]
  const keys = rotation.rows.value.filter(row => row.t >= segment.start && row.t <= segment.end).map(row => row.key)
  assert.equal(rotation.deleteMany(keys.slice(1)), true)
  const shrunk = team.current.value.input.axisTiming.loopSegments[0]
  assert.equal(shrunk.rowCount, 1)
  assert.equal(team.undo(), true)
  assert.deepEqual(team.current.value.input.rows, withCopies.rows)
  assert.deepEqual(team.current.value.input.axisTiming, withCopies.axisTiming)
})

test('开区间严格不含两端，label 写明实际删除步数与开区间', () => {
  const rows = Array.from({ length: 10 }, (_, index) => ({ t: index, step: index + 1 }))
  const result = deleteOpenStepRange({ rows, axisTiming: timing }, 5, 10)
  assert.equal(result.ok, true)
  assert.deepEqual(result.rows.map(row => row.step), [1, 2, 3, 4, 5, 10])
  assert.equal(result.label, '删除第 6–9 步（开区间 5–10）')
  assert.equal(result.axisTiming.loopSegments.length, 0, '复制段随实际行删除而消失')
  assert.deepEqual(deleteOpenStepRange({ rows }, 5, 7).rows.map(row => row.step), [1, 2, 3, 4, 5, 7, 8, 9, 10])
})

test('非法开区间全部拒绝且不产出行变更', () => {
  const rows = Array.from({ length: 5 }, (_, index) => ({ t: index }))
  for (const [start, end] of [[0, 3], [1, 6], [3, 3], [4, 2], [1, 2], [1.5, 4], [NaN, 4], [1, Infinity]]) {
    assert.notEqual(openStepRangeError(rows, start, end), '', `${start}–${end}`)
    assert.equal(deleteOpenStepRange({ rows }, start, end).ok, false)
  }
})

test('开区间删除仅一次 replaceRows 提交、手机共用同一入口且可撤回', () => {
  const team = createTeamStore()
  let commits = 0
  const rotation = createRotationStore({ ...team, replaceRows: (...args) => { commits++; return team.replaceRows(...args) } })
  const before = structuredClone(team.current.value.input.rows)
  const count = before.length
  assert.equal(rotation.deleteStepRange(5, 10), true, team.error.value)
  assert.equal(commits, 1)
  assert.equal(team.current.value.input.rows.length, count - 4)
  assert.equal(team.undoLabel.value, '删除第 6–9 步（开区间 5–10）')
  assert.equal(team.undo(), true)
  assert.deepEqual(team.current.value.input.rows, before)
})

test('时间带像素条与列表使用收缩后的实际范围，点击条或删除按钮发同一段索引', async t => {
  const server = await componentServer(t)
  const View = (await server.ssrLoadModule('/src/rotation/AxisTimingBar.vue.test-client.js')).default
  const removed = []
  const pixelTiming = { ...timing, practicalDuration: 30 }
  const find = mountComponent(t, View, { timing: pixelTiming, idealEnd: 30, rows: input.rows, onDeleteSegment: index => removed.push(index) })
  const first = find(node => node.props?.['data-band'] === 'copy-1')
  assert.equal(first.props.style.left, '40%')
  assert.equal(first.props.style.width, '20%')
  assert.match(first.props.title, /12–18 秒，剩余 3 行/)
  const list = find(node => node.props?.['data-copy-segments'] !== undefined)
  assert.match(textOf(list), /12–18 秒/)
  first.props.onClick()
  find(node => Number(node.props?.['data-delete-segment']) === 2).props.onClick()
  assert.deepEqual(removed, [0, 1])
  const html = await renderToString(createSSRApp(View, { timing: pixelTiming, idealEnd: 30, rows: input.rows }))
  assert.match(html, /data-band="copy-1"[^>]*style="left:\s*40%;width:\s*20%;"/)
  assert.match(html, /剩余 3 行/)
})

test('批量条非法范围禁用并提示，提交动作不越过校验', async t => {
  const server = await componentServer(t)
  const View = (await server.ssrLoadModule('/src/rotation/AxisBatchBar.vue.test-client.js')).default
  const events = []
  const find = mountComponent(t, View, { count: 10, selectedCount: 0, allSelected: false, hasSelection: false, onRemoveRange: (start, end) => events.push([start, end]) })
  const submit = find(node => node.tag === 'button' && textOf(node) === '删除开区间')
  assert.equal(submit.props.disabled, true)
  assert.match(textOf(find(node => node.props?.role === 'status')), /至少包含一步/)
  find(node => node.props?.['data-step-range'] !== undefined).props.onSubmit({ preventDefault() {} })
  assert.deepEqual(events, [], '禁用范围不能通过表单提交绕过')
})

test('批量开区间表单在 390px 使用两列可收缩网格且按钮独占一行', () => {
  const source = readFileSync(new URL('../src/rotation/AxisBatchBar.vue', import.meta.url), 'utf8')
  const css = parse(source.match(/style scoped>([\s\S]*?)<\/style>/)[1])
  const rules = []
  css.walkRules(rule => rules.push({ selector: rule.selector, media: rule.parent.params, declarations: Object.fromEntries(rule.nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value])) }))
  const mobile = rules.find(rule => rule.selector === '.axis-step-range' && rule.media?.includes('max-width: 720px'))
  assert.equal(mobile.declarations['grid-template-columns'], 'repeat(2, minmax(0, 1fr))')
  assert.ok(rules.some(rule => rule.selector === '.axis-step-range button' && rule.declarations['grid-column'] === '1 / -1'))
  assert.ok(rules.some(rule => rule.selector === '.axis-step-range input' && rule.declarations['min-width'] === '0' && rule.declarations['box-sizing'] === 'border-box'))
})
