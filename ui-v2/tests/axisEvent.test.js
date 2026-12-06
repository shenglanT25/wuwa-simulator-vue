import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'
import { selectFollowUps } from '../src/rotation/followUps.js'
import { EVENT_TYPES, eventLabel, eventSummary, isValidEventRow } from '../src/rotation/axisEvent.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const eventFields = ({ t, chr, event, mode, target, hpAfter, note }) => ({
  t, chr, event,
  ...(mode === undefined ? {} : { mode }),
  ...(target === undefined ? {} : { target }),
  ...(hpAfter === undefined ? {} : { hpAfter }),
  ...(note === undefined ? {} : { note }),
})

function memory() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}

test('事件行新增、写回、复制、删除、上下移动与时间排序共用轴操作，且不产伤命中', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const draft = { t: 0, chr: 'jin', event: 'damaged', target: '测试目标', hpAfter: 1234, note: '事件写回' }
  const key = rotation.appendEvent(draft)
  assert.notEqual(key, null, team.error.value)
  const added = team.current.value.input.rows.find(row => row.note === draft.note)
  assert.deepEqual(eventFields(added), draft)
  const view = rotation.rows.value.find(row => row.key === key)
  assert.equal(view.event, 'damaged')
  assert.equal(view.direct, 0)
  assert.equal(view.hitCount, 0)
  assert.equal(team.current.value.result.hits.some(hit => hit.rowIdx === view.rowIndex), false)
  assert.equal(rotation.inspectSettings(view.rowIndex), null)
  assert.equal(rotation.applyRowOverrides(key, { mult: 100 }), '此行无法编辑覆盖项')

  const changed = { t: 0.25, chr: 'jin', event: 'modeSwitch', mode: '测试模态', note: '事件写回' }
  assert.equal(rotation.updateEvent(key, changed), true, team.error.value)
  assert.deepEqual(eventFields(team.current.value.input.rows.find(row => row.note === changed.note)), changed)
  assert.equal(rotation.rows.value.find(row => row.key === key).event, 'modeSwitch')

  assert.equal(rotation.edit('copy', key), true, team.error.value)
  const copies = rotation.rows.value.filter(row => row.event === 'modeSwitch')
  assert.equal(copies.length, 2)
  const copied = copies.find(row => row.key !== key)
  assert.notEqual(copied.key, key)
  assert.deepEqual(eventFields(team.current.value.input.rows[copied.rowIndex]), changed)
  assert.equal(rotation.edit('delete', copied.key), true, team.error.value)
  assert.equal(rotation.rows.value.filter(row => row.event === 'modeSwitch').length, 1)

  assert.equal(rotation.updateRow(key, 't', 99), true, team.error.value)
  assert.equal(rotation.sortByTime(), true, team.error.value)
  assert.equal(rotation.rows.value.at(-1).key, key)
  const beforeMove = rotation.rows.value
  const index = beforeMove.findIndex(row => row.key === key)
  const previousTime = beforeMove[index - 1].t
  const eventTime = beforeMove[index].t
  assert.equal(rotation.edit('up', key), true, team.error.value)
  const moved = rotation.rows.value
  assert.equal(moved[index - 1].key, key)
  assert.equal(moved[index - 1].t, previousTime)
  assert.equal(moved[index].t, eventTime)
  assert.equal(moved[index - 1].event, 'modeSwitch')
  assert.equal(rotation.edit('down', key), true, team.error.value)
  assert.deepEqual(rotation.rows.value.map(row => row.key), beforeMove.map(row => row.key))
})

test('插入事件行后过滤零伤命中，派生来源下标随重映射且总伤不变', () => {
  const input = getPresetInput('plan_jin')
  const baseline = simulateAxis(input)
  const event = { t: 0, chr: input.rows[0].chr, event: 'fieldEnter' }
  const result = simulateAxis({ ...input, rows: [event, ...input.rows] })
  assert.equal(result.total, baseline.total)
  assert.equal(result.hits.length, baseline.hits.length)
  assert.equal(result.rows[0].hitIndexes.length, 0)
  const mohe = selectFollowUps(result.rows, result).items.filter(item => item.hit.code === 'a11')
  assert.equal(mohe.length, 21)
  assert.ok(mohe.every(item => item.ownerRowIndex === 6), '事件行过滤后墨鹤仍应归原 r1（行号顺延）')
})

test('桌面表格与手机卡片共用事件入口，事件行显示参数且不显示伤害', async t => {
  const server = await createServer({
    // ★ 集成胶水：路径必须用 fileURLToPath —— `.pathname` 在中文目录下是百分号编码（%E9%B8%A3…），
    //   Vite 会照着去 fs 找、报「Does the file exist?」。既有测试（rotationRender / singleTarget / skillOriginal）同一写法。
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: RotationView } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const row = { key: 'event-1', rowIndex: 0, t: 1.5, chr: 'jin', event: 'fieldEnter', mode: '模态A', target: '目标A', note: '备注A', direct: 0, hitCount: 0 }
  const props = {
    rows: [row], names: new Map([['jin', '今汐']]),
    members: [{ key: 'jin', name: '今汐', skills: [{ id: 'a1', name: '普攻', type: '普攻' }], echo: { modes: ['模态A'], mode: '模态A' } }],
    result: { rows: [{ ...row, hitIndexes: [] }], hits: [], autoSources: [], direct: 0, effect: 0 },
    rotation: { error: { value: '' }, updateRow() {}, appendEvent() {}, updateEvent() {}, inspectSettings() { return null } },
    resourceRules: {}, zoneLabels: {},
  }
  const previous = globalThis.matchMedia
  let desktop = false
  globalThis.matchMedia = () => ({ matches: desktop })
  t.after(() => {
    if (previous === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = previous
  })
  for (desktop of [false, true]) {
    const html = await renderToString(createSSRApp(RotationView, props))
    assert.match(html, desktop ? /<table[^>]*class="rotation-table"/ : /<ol[^>]*class="rotation-cards"/)
    assert.match(html, />添加行<\/summary>/)
    assert.match(html, /aria-label="添加行类型"/)
    assert.match(html, /data-event="fieldEnter"/)
    assert.match(html, /登场/)
    assert.match(html, /模态 模态A · 目标 目标A · 备注A/)
    assert.match(html, /不产生伤害/)
    assert.doesNotMatch(html, /aria-label="第 1 步技能"/)
  }
})

test('共用事件编辑器按事件类型动态显示字段，隐藏载荷仍原样保存', async t => {
  const server = await componentServer(t)
  const { default: AxisEventDialog } = await server.ssrLoadModule('/src/rotation/AxisEventDialog.vue.test-client.js')
  const dialog = shallowRef(null)
  const calls = []
  const members = [{ key: 'ams', name: '爱弥斯', echo: { modes: ['震谐', '聚爆'], mode: '震谐' } }]
  const Host = defineComponent({ setup: () => () => h(AxisEventDialog, { ref: dialog, members, apply: (...args) => { calls.push(args); return '' } }) })
  const find = mountComponent(t, Host, {})
  dialog.value.open({ key: 'event-7', t: 2.5, chr: 'ams', event: 'modeSwitch', mode: '聚爆', target: '目标B', hpAfter: 0, note: '编辑器备注' })
  await nextTick()
  const type = find(node => node.tag === 'select' && node.props['aria-label'] === '事件类型')
  assert.equal(find(node => node.props.class === 'event-type-hint')?.text, '字段会随事件类型自动变化')
  assert.deepEqual(type.children.filter(node => node.tag === 'option').map(option => option.props.value), Object.keys(EVENT_TYPES))
  assert.ok(find(node => node.props['aria-label'] === '事件角色'))
  assert.ok(find(node => node.props['aria-label'] === '事件时间（秒）'))
  assert.ok(find(node => node.props['aria-label'] === '事件目标模态'))
  assert.equal(find(node => node.props['aria-label'] === '事件目标'), undefined)
  assert.equal(find(node => node.props['aria-label'] === '受击后血量'), undefined)
  assert.equal(find(node => node.props['aria-label'] === '事件备注'), undefined)
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {} })
  assert.deepEqual(calls, [[
    { t: 2.5, chr: 'ams', event: 'modeSwitch', mode: '聚爆', target: '目标B', hpAfter: 0, note: '编辑器备注' },
    'event-7',
  ]])
  dialog.value.close()
  await nextTick()
  const nativeDialog = find(node => node.tag === 'dialog' && node.props['data-event-dialog'] !== undefined)
  assert.equal(nativeDialog.open, false)
  assert.equal(find(node => node.tag === 'form'), undefined)
})

test('切换目标事件（switchTarget）必须有目标，缺了按事件无效处理', () => {
  assert.equal(EVENT_TYPES.switchTarget, '切换目标')
  assert.equal(eventLabel({ event: 'switchTarget' }), '切换目标')
  assert.equal(eventSummary({ event: 'switchTarget', target: '怪物B' }), '目标 怪物B')
  assert.equal(isValidEventRow({ t: 1, chr: 'jin', event: 'switchTarget', target: '怪物A' }), true)
  assert.equal(isValidEventRow({ t: 1, chr: 'jin', event: 'switchTarget' }), false)
  assert.equal(isValidEventRow({ t: 1, chr: 'jin', event: 'switchTarget', target: '   ' }), false)
})

test('轴卡导入与方案导出恢复保留事件字段，默认模态显示并写回配装', async t => {
  const cardUrl = new URL('../../_scripts/baseline/rotations/守岸人@c3.json', import.meta.url)
  const card = JSON.parse(readFileSync(cardUrl, 'utf8'))
  const event = { t: 0, chr: '守岸人', event: 'fieldEnter', note: '轴卡事件' }
  card.rows.unshift(event)
  const text = JSON.stringify(card)
  const team = createTeamStore()
  assert.equal(team.importCard(text), true, team.error.value)
  assert.deepEqual(eventFields(team.current.value.input.rows[0]), event)
  assert.equal(team.current.value.result.rows[0].direct, 0)
  assert.equal(team.current.value.result.rows[0].hitIndexes.length, 0)

  const disk = memory()
  const workspace = createPlanStore(team, () => disk)
  workspace.saveAs('事件轴卡')
  const exported = workspace.exportFile()
  assert.match(exported, /"event": "fieldEnter"/)
  const restored = createTeamStore()
  const restoredWorkspace = createPlanStore(restored, () => memory())
  assert.equal(restoredWorkspace.importFile(exported, '事件方案.json'), true, restored.error.value)
  assert.deepEqual(eventFields(restored.current.value.input.rows[0]), event)
  assert.equal(restored.current.value.result.rows[0].hitIndexes.length, 0)
  assert.equal(team.importCard(text.replace('"fieldEnter"', '"unknownEvent"')), false)
  assert.match(team.error.value, /事件无效/)

  const modeKey = team.catalog.characters.find(character => character.name === '爱弥斯').key
  team.changeCharacter('main', modeKey)
  assert.equal(team.error.value, '')
  const member = team.current.value.members.find(item => item.key === modeKey)
  assert.deepEqual(member.echo.modes, ['震谐', '聚爆'])
  const nextMode = member.echo.modes.find(mode => mode !== member.echo.mode)
  team.changeLoadout(modeKey, 'mode', nextMode)
  assert.equal(team.error.value, '')
  assert.equal(team.current.value.input.loadout[modeKey].mode, nextMode)
  assert.equal(team.current.value.members.find(item => item.key === modeKey).echo.mode, nextMode)

  const server = await componentServer(t)
  const { default: CharSlotCard } = await server.ssrLoadModule('/src/team/CharSlotCard.vue.test-client.js')
  const changes = []
  const find = mountComponent(t, CharSlotCard, {
    member: team.current.value.members.find(item => item.key === modeKey),
    members: team.current.value.members,
    catalog: team.catalog,
    onLoadout: (...args) => changes.push(args),
  })
  const select = find(node => node.tag === 'select' && node.props['aria-label'] === `${member.name}默认模态`)
  assert.equal(select.props.value, nextMode)
  assert.deepEqual(select.children.filter(node => node.tag === 'option').map(option => option.props.value), member.echo.modes)
  select.props.onChange({ target: { value: member.echo.modes[0] } })
  assert.deepEqual(changes, [[modeKey, 'mode', member.echo.modes[0]]])
})
