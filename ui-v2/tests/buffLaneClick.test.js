import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const rows = [
  { key: 'k0', rowIndex: 0, t: 0, chr: 'fei', skill: 'a01', direct: 10, hitCount: 1 },
  { key: 'k1', rowIndex: 1, t: 1, chr: 'fei', event: 'fieldEnter', direct: 0, hitCount: 0 },
  { key: 'k2', rowIndex: 2, t: 2, chr: 'fei', skill: 'a01', direct: 20, hitCount: 1 },
]
const result = {
  direct: 30, effect: 0, duration: 10,
  rows: [{ hitIndexes: [0] }, { hitIndexes: [] }, { hitIndexes: [1] }],
  hits: [{ idx: 0, t: 0, dmg: 10, rowIdx: 0 }, { idx: 1, t: 2, dmg: 20, rowIdx: 2 }],
  autoSources: [],
  buffWindowHistory: [
    { id: 'skill-buff', name: '技能增益', start: 0, end: 5, sourceRowIdx: 0, sourceKind: 'skill', sourceChr: '菲比', sourceChrKey: 'fei', sourceSkillId: 'a01', sequence: 1 },
    { id: 'event-buff', name: '事件增益', start: 1, end: 4, sourceRowIdx: 1, sourceKind: 'event', sourceChr: '菲比', sourceChrKey: 'fei', sourceEvent: 'fieldEnter', sequence: 2 },
    { id: 'null-buff', name: '常驻增益', start: 0, end: 9, sourceRowIdx: null, sourceKind: 'unknown', sequence: 3 },
  ],
}

function fakeBrowser(t) {
  const restore = []
  for (const [key, value] of Object.entries({
    matchMedia: () => Object.assign(new EventTarget(), { matches: true }),
    window: Object.assign(new EventTarget(), { innerHeight: 900 }),
    document: Object.assign(new EventTarget(), { documentElement: { clientHeight: 900, clientWidth: 1280 } }),
    ResizeObserver: class { observe() {} disconnect() {} },
    cancelAnimationFrame() {},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    restore.push(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  t.after(() => restore.forEach(reset => reset()))
}

test('桌面 Buff 竖线点击：技能行开行检查器、事件行开事件编辑器、null 来源不跳', async t => {
  fakeBrowser(t)
  const server = await componentServer(t)
  const { default: View } = await server.ssrLoadModule('/src/rotation/RotationView.vue.test-client.js')
  const members = [{ key: 'fei', name: '菲比', skills: [{ id: 'a01', name: '普攻', group: '普攻' }] }]
  const find = mountComponent(t, View, { rows, names: new Map([['fei', '菲比']]), members, result, rotation: { inspectSettings: () => null }, resourceRules: {}, zoneLabels: {}, timing: {}, timerDisplay: at => at, timerToActual: at => at })
  const windowButton = rowIndex => rowIndex === null
    ? find(node => node.tag === 'button' && node.props['data-source-row-index'] == null && String(node.props.class || '').includes('buff-window'))
    : find(node => node.tag === 'button' && node.props['data-source-row-index'] === rowIndex && String(node.props.class || '').includes('buff-window'))
  const drawer = () => find(node => node.tag === 'dialog' && String(node.props.class || '').includes('breakdown-drawer'))
  const eventDialog = () => find(node => node.tag === 'dialog' && node.props['data-event-dialog'] !== undefined)
  assert.ok(windowButton(0), '技能来源行必须画竖线')
  assert.ok(windowButton(1), '事件来源行必须画竖线')
  assert.ok(windowButton(null), 'null 来源按时间画竖线')

  windowButton(0).props.onClick({ stopPropagation() {} })
  await nextTick()
  assert.equal(drawer().open, true, '技能来源行必须打开行检查器')
  assert.notEqual(eventDialog().open, true, '技能来源行不得打开事件编辑器')

  windowButton(1).props.onClick({ stopPropagation() {} })
  await nextTick()
  assert.equal(eventDialog().open, true, '事件来源行必须打开事件编辑器')

  const drawerBefore = drawer().open
  const eventBefore = eventDialog().open
  windowButton(null).props.onClick({ stopPropagation() {} })
  await nextTick()
  assert.equal(drawer().open, drawerBefore, 'null 来源不得改动行检查器')
  assert.equal(eventDialog().open, eventBefore, 'null 来源不得打开事件编辑器')
})