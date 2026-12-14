import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { buildBuffFlowGraph } from '../src/rotation/buffFlowGraph.js'

const names = new Map([['绯雪', '绯雪'], ['洛瑟菈', '洛瑟菈'], ['穗穗', '穗穗']])
const row = { rowIndex: 3, chr: '绯雪', skill: 'a03', t: 1.48 }
const groups = {
  selfOther: [
    { id: 'bx_gy_cdm1', name: '绯雪固有·细雪：雪锈≥1时爆伤+40%', who: '绯雪', live: true, status: 'skill', zone: 'cdm', sourceRowIdx: 2, sourceLabel: '第3步·绯雪·普攻·常世身第二段伤害' },
    { id: 'bx_sf_deep', name: '绯雪·细雪：目标受到【霜冻效应】伤害加深30%', who: '绯雪', live: true, status: 'skill', zone: 'effectdeep', effect: true, sourceRowIdx: 3, sourceLabel: '第4步·绯雪·普攻·常世身第三段伤害' },
  ],
  selfWeapon: [{ id: 'wp:绯雪:top:atk', name: '武器·灼霜 atk+12.0%', who: '绯雪', live: true, status: 'skill', zone: 'atk', sourceRowIdx: null, sourceLabel: null }],
  teamSkill: [{ id: 'future', name: '未来才触发', who: '穗穗', live: false, status: 'inactive', sourceRowIdx: 18, sourceLabel: '第19步·穗穗' }],
}
const windows = [
  { id: 'bx_gy_cdm1', name: groups.selfOther[0].name, sourceRowIdx: 2, sourceChr: '绯雪', sourceSkillName: '普攻·常世身第二段伤害', start: 0.8, end: 1033.67, closedAt: null, closeReason: 'end_of_axis', rowHits: [{ rowIdx: 3, t: 1.48 }] },
  { id: 'bx_sf_deep', name: groups.selfOther[1].name, sourceRowIdx: 3, sourceChr: '绯雪', sourceSkillName: '普攻·常世身第三段伤害', start: 1.48, end: 1000.48, closedAt: 1.6, closeReason: 'refresh', rowHits: [] },
]
const hits = [
  { name: '普攻·常世身第三段伤害', buffIds: ['wp:绯雪:top:atk', 'bx_sf_deep', 'bx_gy_cdm1'], buffs: ['武器·灼霜 atk+12.0%', groups.selfOther[1].name, groups.selfOther[0].name],
    buffTrace: [{ id: 'wp:绯雪:top:atk', name: '武器·灼霜 atk+12.0%', status: 'skill' }, { id: 'bx_sf_deep', name: groups.selfOther[1].name, status: 'character' }],
    effectBuffIds: ['bx_sf_deep'] },
]

test('Buff 图只合并候选、命中证据和本行相关窗口，不把未来候选当来源', () => {
  const graph = buildBuffFlowGraph({ row, hits, windows, groups, names, zoneLabels: { cdm: '暴击伤害', atk: '攻击' }, skillName: '普攻·常世身第三段伤害' })
  assert.deepEqual(graph.nodes.map(node => [node.id, node.status, node.source.rowIndex]), [
    ['wp:绯雪:top:atk', 'covered', null], ['bx_gy_cdm1', 'unknown', 2], ['bx_sf_deep', 'covered', 3],
  ])
  assert.equal(graph.nodes.some(node => node.id === 'future'), false)
  assert.equal(graph.nodes.find(node => node.id === 'bx_sf_deep').window.label, '1.48 秒 → 常驻规则')
  assert.match(graph.nodes.find(node => node.id === 'bx_sf_deep').window.closeLabel, /重新触发.*1.6 秒/)
  assert.equal(graph.nodes.find(node => node.id === 'wp:绯雪:top:atk').window.label, '窗口未记录')
  assert.equal(graph.currentSkill.skill, '普攻·常世身第三段伤害')
})

test('同一击的独立效应证据优先于普通角色证据，不误报部分吃到', () => {
  const graph = buildBuffFlowGraph({ row, hits, windows, groups, names, skillName: '普攻第三段' })
  assert.equal(graph.nodes.find(node => node.id === 'bx_sf_deep').status, 'covered')
  assert.equal(graph.nodes.find(node => node.id === 'bx_sf_deep').hitLabel, '1/1 击吃到')
})

test('多击部分覆盖与明确未吃到分开，缺失证据统一为无法确认', () => {
  const multi = [{ buffTrace: [{ id: 'a', name: '甲', status: 'skill' }] }, { buffTrace: [{ id: 'a', name: '甲', status: 'red' }, { id: 'b', name: '乙', status: 'red' }] }]
  const graph = buildBuffFlowGraph({ row, hits: multi, groups: {}, windows: [], names, skillName: '测试技能' })
  assert.equal(graph.nodes.find(node => node.id === 'a').status, 'mixed')
  assert.equal(graph.nodes.find(node => node.id === 'b').status, 'not-covered')
  const missing = buildBuffFlowGraph({ row, hits: [{ buffIds: ['c'] }], groups: {}, windows: [], names, skillName: '测试技能' })
  assert.equal(missing.nodes[0].status, 'unknown')
  assert.equal(missing.nodes[0].name, '名称未记录')
  assert.equal(missing.nodes[0].hitLabel, '0/1 击吃到')
  assert.equal(missing.nodes[0].statusLabel, '无法确认')
})

test('Buff 图显示中文逐击贡献，固定伤害与固定攻击保持平数', () => {
  const contributionHits = [{ buffTrace: [
    { id: 'fix:damage', name: 'fix:damage', status: 'skill', contribution: { zone: 'fixDmg', value: 61803 } },
    { id: 'fix:attack', name: 'fix:attack', status: 'skill', contribution: { zone: 'fixAtk', value: 250 } },
    { id: 'atk', name: '武器 atk+20%', status: 'skill', contribution: { zone: 'atk', value: 0.2 } },
  ] }]
  const graph = buildBuffFlowGraph({ row, hits: contributionHits, groups: {}, windows: [], names,
    zoneLabels: { atk: '攻击', fixDmg: '固定伤害', fixAtk: '固定攻击' }, skillName: '测试技能' })
  assert.equal(graph.nodes.find(node => node.id === 'fix:damage').contributionLabel, '固定伤害 +61803.00')
  assert.equal(graph.nodes.find(node => node.id === 'fix:attack').contributionLabel, '固定攻击 +250.00')
  assert.equal(graph.nodes.find(node => node.id === 'atk').contributionLabel, '攻击 +20.00%')
  assert.equal(graph.nodes.find(node => node.id === 'atk').name, '武器 攻击+20%')
  assert.doesNotMatch(JSON.stringify(graph.nodes.map(node => node.contributionLabel)), /fixDmg|fixAtk|\batk\b/)
})

test('Buff 图组件只显示玩家文案，来源可定位，开关派发原 Buff 草稿事件', async t => {
  const server = await componentServer(t)
  const { default: Graph } = await server.ssrLoadModule('/src/rotation/BuffFlowGraph.vue.test-client.js')
  const graph = buildBuffFlowGraph({ row, hits, windows, groups, names, zoneLabels: { cdm: '暴击伤害', atk: '攻击' }, skillName: '普攻·常世身第三段伤害' })
  const html = await renderToString(createSSRApp(Graph, { graph, states: {} }))
  assert.match(html, /来源动作 → Buff 窗口 → 本次技能命中/)
  assert.match(html, /第 3 步 · 绯雪 · 普攻·常世身第二段伤害/)
  assert.match(html, /常驻规则/)
  assert.match(html, /实际吃到/)
  assert.doesNotMatch(formText(html), /bx_gy_cdm1|wp:绯雪|sourceChrKey|rowIdx|ACK/)
  const events = []
  const find = mountComponent(t, Graph, { graph, states: {}, onBuffState: (...args) => events.push(['buff', ...args]), onLocate: rowIndex => events.push(['locate', rowIndex]) })
  find(node => node.props['data-source-row'] === 2).props.onClick()
  find(node => node.props['aria-label'] === '绯雪固有·细雪：雪锈≥1时爆伤+40% 享受开关').props.onChange({ target: { value: 'off' } })
  assert.deepEqual(events, [['locate', 2], ['buff', 'bx_gy_cdm1', 'off']])
})

test('真实审计轴第 4 步：分类看到固有、武器与首位声骸，资源账本不进入 Buff 目录', async t => {
  const input = { version: 1, team: { main: '绯雪', sub1: '洛瑟菈', sub2: '穗穗' }, rows: [
    { t: 0, chr: '绯雪', event: 'fieldEnter' }, { t: 0.8, chr: '绯雪', skill: 'a02' },
    { t: 1.48, chr: '绯雪', skill: 'a03' }, { t: 1.6, chr: '洛瑟菈', skill: 'a02' },
  ] }
  const result = simulateAxis(input)
  const settings = getRowSettings(input, 2, result)
  const graph = buildBuffFlowGraph({ row: { rowIndex: 2, chr: '绯雪', skill: 'a03', t: 1.48 },
    hits: result.rows[2].hits, windows: result.buffWindowHistory, groups: settings.buffs, names, skillName: '普攻·常世身第三段伤害' })
  assert.ok(graph.nodes.some(node => node.name.includes('细雪')))
  assert.ok(graph.nodes.every(node => !/胶卷|落雪/.test(node.name)), '雪锈可以出现在细雪 Buff 名称中，但资源节点不能进入图中')
  const server = await componentServer(t)
  const { default: HitBreakdown } = await server.ssrLoadModule('/src/rotation/HitBreakdown.vue.test-client.js')
  const members = [{ key: '绯雪', name: '绯雪', slot: 'main' }, { key: '洛瑟菈', name: '洛瑟菈', slot: 'sub1' }, { key: '穗穗', name: '穗穗', slot: 'sub2' }]
  const hit = result.hits[result.rows[2].hitIndexes[0]]
  const html = await renderToString(createSSRApp(HitBreakdown, { hit, title: '命中 1', buffGroups: settings.buffs,
    buffStates: settings.states, buffWindows: result.buffWindowHistory, names, members, zoneLabels: {} }))
  assert.match(html, /data-buff-catalog/)
  assert.match(html, /data-buff-member="绯雪"/)
  assert.match(html, /data-buff-group="core"/)
  assert.match(html, /data-buff-group="echo"/)
  assert.match(html, /绯雪 · 固有技能/)
  assert.match(html, /绯雪 · 武器/)
  assert.match(html, /绯雪 · 首位声骸/)
  assert.doesNotMatch(formText(html), /胶卷|洛瑟菈 · 胶卷|sourceChrKey|rowIdx|ACK/)
})

function formText(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/&[^;]+;/g, ' ')
}

test('分类开关进入同一份行草稿，恢复自动不产生脏补丁，应用走原回调', async t => {
  const input = { version: 1, team: { main: '绯雪', sub1: null, sub2: null }, rows: [
    { t: 0, chr: '绯雪', event: 'fieldEnter' }, { t: 0.8, chr: '绯雪', skill: 'a02' }, { t: 1.48, chr: '绯雪', skill: 'a03' },
  ] }
  const result = simulateAxis(input)
  const ctx = shallowRef(getRowSettings(input, 2, result))
  const patches = [], dirty = []
  function apply(patch) {
    patches.push(JSON.parse(JSON.stringify(patch)))
    input.rows[2] = parseRowOverrides(input, 2, patch)
    ctx.value = getRowSettings(input, 2, simulateAxis(input))
    return ''
  }
  const Form = await (await componentServer(t)).ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  let api = null
  const find = mountComponent(t, defineComponent({ setup: () => () => h(Form.default, { ref: value => { api = value }, row: input.rows[2], settings: ctx.value,
    buffWindows: result.buffWindowHistory, hits: result.rows[2].hits, names, skillName: '普攻·常世身第三段伤害', apply,
    onDirtyChange: value => dirty.push(value) }) }), {})
  assert.ok(api?.setBuffStates)
  api.setBuffStates({ bx_gy_cdm1: 'off' })
  await nextTick()
  assert.equal(dirty.at(-1), true)
  find(node => node.tag === 'form').props.onSubmit({ preventDefault() {}, currentTarget: { elements: [] } })
  await nextTick()
  assert.equal(patches.length, 1)
  assert.equal(Object.values(patches[0].buffStates)[0], 'off')
  assert.equal(dirty.at(-1), false)
})
