import assert from 'node:assert/strict'
import test from 'node:test'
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

// 旧「Buff 追踪」列里的悬浮读窗/点击复用技能/灰色候选按需加载，已连同该列按需求整体移除；
// 当前状态列与 Buff 流转的契约分别由 axisRowEditorUi.test.js、resourceStateFlow.test.js 覆盖。
test('轴表已移除 Buff 追踪列与候选检查控件', async t => {
  const { find, inspectionCount } = await mount(t)
  assert.equal(find(n => n.tag === 'th' && n.text === 'Buff 追踪'), undefined)
  assert.equal(find(n => n.props['data-buff-id']), undefined)
  assert.equal(find(node => node.tag === 'button' && /检查未触发候选/.test(node.text || '')), undefined)
  assert.equal(inspectionCount(), 0)
})

test('窄屏保持原来的轴卡入口，不挂桌面 Buff 表列或候选控件', async t => {
  const { find, inspectionCount } = await mount(t, false)
  assert.ok(find(n => n.tag === 'ol' && n.props['aria-label'] === '输出轴步骤'))
  assert.equal(find(n => n.tag === 'select' && n.props['aria-label'] === '按 Buff 筛选'), undefined)
  assert.equal(inspectionCount(), 0)
})
