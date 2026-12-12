import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const rows = [
  { key: 'k0', rowIndex: 0, t: 0, chr: 'fei', skill: 'a01', direct: 10, hitCount: 1 },
  { key: 'k1', rowIndex: 1, t: 1, chr: 'fei', event: 'fieldEnter', direct: 0, hitCount: 0 },
  { key: 'k2', rowIndex: 2, t: 2, chr: 'fei', skill: 'a01', direct: 20, hitCount: 1 },
  { key: 'k3', rowIndex: 3, t: 3, chr: 'fei', skill: 'a01', direct: 20, hitCount: 1 },
]
const result = {
  direct: 50, effect: 0, duration: 10,
  rows: [{ hitIndexes: [0] }, { hitIndexes: [] }, { hitIndexes: [1] }, { hitIndexes: [3] }],
  hits: [
    { idx: 1, t: 0, dmg: 10, rowIdx: 0, buffTrace: [] },
    { idx: 2, t: 2, dmg: 20, rowIdx: 2, buffTrace: [{ id: 'skill-buff', status: 'skill' }, { id: 'null-buff', status: 'character' }] },
    { idx: 3, t: 2.5, dmg: 3, chr: 'fei', name: '追加', buffTrace: [{ id: 'skill-buff', status: 'skill' }] },
    { idx: 4, t: 3, dmg: 20, rowIdx: 3, buffTrace: [] },
  ],
  autoSources: [[2, 0, 'attach']],
  buffWindowHistory: [
    { id: 'scheduled-buff', name: '排程增益', start: 1.5, end: 4, sourceRowIdx: 0, sourceDerived: true,
      sourceSkillName: '派生技能', sourceAction: { skillName: '普攻一段', at: 0 }, triggerConfirmed: true, triggerMode: 'passive',
      rowHits: [{ rowIdx: 0, t: 1.5, derived: true, scheduled: true, triggerMode: 'passive' }] },
    { id: 'skill-buff', name: '同名增益', start: 0, end: 5, sourceRowIdx: 0, sourceKind: 'skill', sourceSkillName: '普攻一段', sequence: 1, triggerConfirmed: true, rowHits: [{ rowIdx: 0, t: 0 }] },
    { id: 'event-buff', name: '事件增益', start: 1, end: 4, sourceRowIdx: 1, sourceKind: 'event', sourceEvent: 'fieldEnter', sequence: 2, triggerConfirmed: true, rowHits: [{ rowIdx: 1, t: 1 }] },
    { id: 'null-buff', name: '同名增益', start: 0, end: 9, sourceRowIdx: null, sourceKind: 'unknown', sequence: 3 },
  ],
}

function fakeBrowser(t, desktop) {
  const restore = []
  for (const [key, value] of Object.entries({
    matchMedia: () => Object.assign(new EventTarget(), { matches: desktop }),
    window: Object.assign(new EventTarget(), { innerHeight: 900 }),
    document: Object.assign(new EventTarget(), { documentElement: { clientHeight: 900, clientWidth: desktop ? 1280 : 390 } }),
    ResizeObserver: class { observe() {} disconnect() {} },
    cancelAnimationFrame() {},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    restore.push(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  t.after(() => restore.forEach(reset => reset()))
}

async function mount(t, desktop = true) {
  fakeBrowser(t, desktop)
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue.test-client.js')
  const members = [{ key: 'fei', name: '菲比', skills: [{ id: 'a01', name: '普攻', group: '普攻' }] }]
  let inspected = 0
  const inspection = [{}, {}, {}, { settings: { buffs: { selfSkill: [{ id: 'missed', name: '未触发项', status: 'inactive' }] } } }]
  const rotation = { inspectSettings: () => null, inspectAxis: () => { inspected++; return inspection } }
  const find = mountComponent(t, View, { rows, names: new Map([['fei', '菲比']]), members, result, rotation, resourceRules: {}, zoneLabels: {}, timing: {}, timerDisplay: at => at, timerToActual: at => at })
  return { find, inspectionCount: () => inspected }
}

const stepOf = node => node.parent?.parent?.parent?.props['data-step']
const button = (find, id, step) => find(n => n.props['data-buff-id'] === id && (step == null || stepOf(n) === step))
const click = node => node.props.onClick({ stopPropagation() {} })

test('实际轴表：Buff 同行显示，悬浮读开窗和命中；点击复用技能、事件定位', async t => {
  const { find } = await mount(t)
  const drawer = () => find(n => n.tag === 'dialog' && String(n.props.class || '').includes('breakdown-drawer'))
  const eventDialog = () => find(n => n.tag === 'dialog' && n.props['data-event-dialog'] !== undefined)
  const skill = button(find, 'skill-buff', 1), used = button(find, 'skill-buff', 3), ev = button(find, 'event-buff', 2)
  const scheduled = button(find, 'scheduled-buff', 1)
  assert.match(scheduled.props.title, /本行安排的派生开窗：1.5 秒（被动）/)
  assert.match(scheduled.props.title, /来源：派生技能\n来源动作：第 1 步 · 普攻一段 · 0 秒\n窗口开始：1.5 秒/)
  assert.doesNotMatch(scheduled.props.title, /本拍开窗/)
  assert.equal(scheduled.props['data-source-row-index'], 0)
  click(scheduled)
  await nextTick()
  assert.equal(drawer().open, true)
  assert.equal(skill.parent.parent.tag, 'td')
  const buffHeading = find(n => n.tag === 'th' && n.text === 'Buff 追踪')
  assert.equal(buffHeading.parent.children[buffHeading.parent.children.indexOf(buffHeading) - 1].text, '技能／事件')
  assert.match(skill.props.title, /本拍开窗／续窗：第 1 步 · 0 秒/)
  assert.match(skill.props.title, /触发方式：未记录；来源：普攻一段/)
  assert.match(used.props.title, /实际吃到/)
  assert.match(ev.props.title, /来源：登场/)
  assert.equal(used.props['data-source-row-index'], 0)
  const derived = find(n => n.props['data-buff-id'] === 'skill-buff' && n.parent?.parent?.parent?.props['data-followup'] === 3)
  assert.match(derived.props.title, /实际吃到/)
  assert.equal(find(n => n.tag === 'div' && n.props.class === 'buff-lane-overlay'), undefined)
  click(used)
  await nextTick()
  assert.equal(drawer().open, true)
  assert.notEqual(eventDialog().open, true)
  click(ev)
  await nextTick()
  assert.equal(eventDialog().open, true)
})

test('同名 Buff 按 ID 筛选；未知来源不误跳，灰色候选按需加载', async t => {
  const { find, inspectionCount } = await mount(t)
  assert.equal(inspectionCount(), 0)
  assert.equal(button(find, 'missed'), undefined)
  const nullSource = button(find, 'null-buff', 3)
  assert.match(nullSource.props.title, /窗口存在，本次没吃到/)
  assert.equal(nullSource.props['data-source-row-index'], undefined)
  assert.match(find(n => n.tag === 'option' && n.props.value === 'null-buff').text, /同名增益 · null-buff/)
  click(nullSource)
  await nextTick()
  assert.equal(button(find, 'skill-buff'), undefined)
  assert.ok(button(find, 'null-buff', 3))
  assert.ok(find(n => n.tag === 'summary' && /查看窗口记录（1）/.test(n.text)))
  assert.ok(!find(n => n.tag === 'dialog' && n.open))
})

test('候选检查只在点击后读取；明确未触发和无关行分别呈灰色与空白', async t => {
  const { find, inspectionCount } = await mount(t)
  const control = text => find(node => node.tag === 'button' && node.text === text)
  assert.equal(inspectionCount(), 0)
  click(control('检查未触发候选'))
  await nextTick()
  assert.equal(inspectionCount(), 1)
  const missed = button(find, 'missed', 4)
  assert.ok(missed)
  assert.ok(find(n => n.props['data-buff-state'] === 'inactive' && n.parent === missed))
  assert.equal(button(find, 'missed', 3), undefined)
  click(control('隐藏候选检查'))
  await nextTick()
  assert.equal(button(find, 'missed'), undefined)
})

test('窄屏保持原来的轴卡入口，不挂桌面 Buff 表列或候选控件', async t => {
  const { find, inspectionCount } = await mount(t, false)
  assert.ok(find(n => n.tag === 'ol' && n.props['aria-label'] === '输出轴步骤'))
  assert.equal(find(n => n.tag === 'select' && n.props['aria-label'] === '按 Buff 筛选'), undefined)
  assert.equal(inspectionCount(), 0)
})
