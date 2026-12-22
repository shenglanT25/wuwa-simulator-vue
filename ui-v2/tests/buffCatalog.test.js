import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { buffCategoryOf, buffStatusView, buffTriggerText, collectBuffCategories, collectBuffTree } from '../src/rotation/buffCatalog.js'
import { getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { componentServer } from './helpers/componentHost.js'

const names = new Map([['绯雪', '绯雪'], ['穗穗', '穗穗'], ['洛瑟菈', '洛瑟菈']])

test('Buff 来源分类覆盖技能、武器、共鸣链、套装与首位声骸', () => {
  const samples = [
    [{ id: 'a', sourceKind: 'normal', sourceChr: '绯雪' }, '常态攻击'],
    [{ id: 'b', sourceKind: 'circuit', sourceChr: '绯雪' }, '共鸣回路'],
    [{ id: 'c', sourceKind: 'innate', sourceChr: '绯雪' }, '固有技能'],
    [{ id: 'd', sourceKind: 'skill', sourceChr: '绯雪' }, '共鸣技能'],
    [{ id: 'e', sourceKind: 'liberation', sourceChr: '绯雪' }, '共鸣解放'],
    [{ id: 'f', sourceKind: 'intro', sourceChr: '绯雪' }, '变奏'],
    [{ id: 'g', sourceKind: 'outro', sourceChr: '穗穗' }, '延奏'],
    [{ id: 'wp:x', sourceChr: '绯雪' }, '武器'],
    [{ id: 'h', chain: 3, sourceChr: '绯雪' }, '共鸣链'],
    [{ id: 'i', setName: '轻云出月', sourceChr: '绯雪' }, '声骸套装'],
    [{ id: 'j', sourceKind: 'firstEcho', sourceChr: '绯雪' }, '首位声骸'],
  ]
  for (const [buff, label] of samples) assert.equal(buffCategoryOf(buff).label, label)
})

test('Buff 状态与触发提示使用玩家文案，不暴露内部字段', () => {
  assert.deepEqual(buffStatusView({ status: 'skill' }), { key: 'skill', label: '本技能吃到' })
  assert.deepEqual(buffStatusView({ status: 'character' }), { key: 'character', label: '角色可享受，本技能未吃到' })
  assert.deepEqual(buffStatusView({ status: 'red' }), { key: 'red', label: '角色未享受' })
  assert.equal(buffStatusView({ status: 'unknown' }).label, '无法确认')
  const text = buffTriggerText({ triggerKind: 'skill', sourceRowIndex: 4, sourceChr: '绯雪', sourceSkillName: '普攻·常世身第三段伤害', triggerAt: 1.48 }, names)
  assert.match(text, /第 5 步 · 绯雪 · 普攻·常世身第三段伤害 · 1.48 秒/)
  assert.match(buffTriggerText({ triggerKind: 'skill', sourceRowIdx: 4, sourceChr: '绯雪', sourceSkillName: '普攻·常世身第三段伤害', triggerAt: 1.48 }, names), /第 5 步 · 绯雪 · 普攻·常世身第三段伤害 · 1.48 秒/)
  assert.equal(buffTriggerText({ triggerKind: 'passive' }, names), '被动触发／常驻规则')
})

test('真实候选投影提供分类元数据并生成只读首位声骸条目', () => {
  const input = { version: 1, team: { main: '绯雪', sub1: '洛瑟菈', sub2: '穗穗' }, rows: [
    { t: 0, chr: '绯雪', event: 'fieldEnter' }, { t: .8, chr: '绯雪', skill: 'a02' },
    { t: 1.48, chr: '绯雪', skill: 'a03' }, { t: 1.6, chr: '洛瑟菈', skill: 'a02' },
  ] }
  const result = simulateAxis(input)
  const settings = getRowSettings(input, 2, result)
  const all = Object.values(settings.buffs).flat()
  assert.equal(all.find(buff => buff.id === 'bx_gy_cdm1').sourceKind, 'innate')
  assert.equal(all.find(buff => buff.id === 'ss_yanzou_deep').sourceKind, 'outro')
  assert.equal(all.find(buff => buff.id === 'wp:绯雪:top:atk').sourceKind, 'weapon')
  const first = all.find(buff => buff.id === 'first-echo:绯雪')
  assert.equal(first.sourceKind, 'firstEcho')
  assert.equal(first.readOnly, true)
  assert.equal(first.canForceOn, false)
  const categories = collectBuffCategories(settings.buffs, names)
  assert.ok(categories.some(category => category.label === '绯雪 · 固有技能'))
  assert.ok(categories.some(category => category.label === '绯雪 · 武器'))
  assert.ok(categories.some(category => category.label === '绯雪 · 首位声骸'))
  const members = [{ key: '绯雪', name: '绯雪', slot: 'main' }, { key: '洛瑟菈', name: '洛瑟菈', slot: 'sub1' }, { key: '穗穗', name: '穗穗', slot: 'sub2' }]
  const tree = collectBuffTree(settings.buffs, members, names)
  assert.deepEqual(tree.members.map(member => member.name), ['绯雪', '洛瑟菈', '穗穗'])
  assert.deepEqual(tree.members[0].groups.map(group => group.id), ['skills', 'core', 'echo'])
  assert.ok(tree.members[0].groups.find(group => group.id === 'core').items.some(buff => buff.id === 'bx_gy_cdm1'))
  assert.ok(tree.members[0].groups.find(group => group.id === 'echo').items.some(buff => buff.id === 'first-echo:绯雪'))
  assert.equal(tree.unmatched.length, 0)
})

test('Buff 目录组件显示分类、状态、开关与证据，且不显示内部键', async t => {
  const server = await componentServer(t)
  const { default: RowBuffCatalog } = await server.ssrLoadModule('/src/rotation/RowBuffCatalog.vue.test-client.js')
  const groups = {
    selfOther: [{ id: 'bx', name: '绯雪固有·细雪', who: '绯雪', sourceChr: '绯雪', sourceKind: 'innate', status: 'skill', canForceOn: true, triggerKind: 'skill', sourceRowIndex: 1, sourceSkillName: '普攻·常世身第二段伤害', triggerAt: .8 }],
    selfSet: [{ id: 'first-echo:绯雪', name: '首位声骸·万囮牢·朽躯', who: '绯雪', sourceChr: '绯雪', sourceKind: 'firstEcho', status: 'character', readOnly: true, canForceOn: false, triggerKind: 'passive' }],
  }
  const hits = [{ name: '普攻·常世身第三段伤害', t: 1.48, buffIds: ['bx'], buffTrace: [{ id: 'bx', status: 'skill', contribution: { zone: 'cdm', value: .4 } }] }]
  const members = [{ key: '绯雪', name: '绯雪', slot: 'main' }]
  const html = await renderToString(createSSRApp(RowBuffCatalog, { groups, states: {}, names, members, hits, zoneLabels: { cdm: '暴击伤害' } }))
  assert.match(html, /<details class="buff-catalog"/)
  assert.doesNotMatch(html, /<details class="buff-member"[^>]*\bopen\b/)
  assert.doesNotMatch(html, /<details class="buff-source-group"[^>]*\bopen\b/)
  assert.match(html, /data-buff-member="绯雪"/)
  assert.match(html, /data-buff-group="core"/)
  assert.match(html, /绯雪 · 固有技能/)
  assert.doesNotMatch(html, /被动／常驻|触发与证据/)
  assert.match(html, /本技能吃到/)
  assert.match(html, /角色可享受，本技能未吃到/)
  assert.match(html, /首位声骸·万囮牢·朽躯/)
  assert.match(html, /去高级配装/)
  assert.match(html, /暴击伤害 \+40.00%/)
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /sourceRowIdx|sourceChr|triggerKind|first-echo:/)
})

test('穗穗套装、延奏与固有证据严格落到用户指定的三组', async t => {
  const server = await componentServer(t)
  const { default: RowBuffCatalog } = await server.ssrLoadModule('/src/rotation/RowBuffCatalog.vue.test-client.js')
  const hits = [{ chr: '绯雪', t: 32.1, buffTrace: [
    { id: 'ylhc_p5c', name: '羽落空尘之歌5件套·【重明之羽】全队攻击+25%', owner: '套装', fromSet: 'ylhc', status: 'skill' },
    { id: 'ss_yanlan_ready_绯雪', name: '穗穗·600芳菲：下次延奏授予烟岚', owner: '穗穗', status: 'unknown' },
    { id: 'ss_pass_crit_dyn', name: '穗穗固有·近水纳天光 该次攻击暴击率+80%', status: 'red' },
    { id: 'sui_effcap_dyn', name: '穗穗·山河水境·层数上限：目标【霜渐效应】+3(15s)', owner: '穗穗', status: 'character' },
  ] }]
  const members = [{ key: '穗穗', name: '穗穗', slot: 'sub2', set: 'ylhc' }]
  const html = await renderToString(createSSRApp(RowBuffCatalog, { groups: {}, states: {}, names, members, hits, zoneLabels: {} }))
  assert.match(html, /data-buff-member="穗穗"/)
  assert.match(html, /data-buff-group="echo"[\s\S]*?data-buff-id="ylhc_p5c"/)
  assert.match(html, /data-buff-group="skills"[\s\S]*?data-buff-id="ss_yanlan_ready_绯雪"/)
  assert.match(html, /data-buff-group="core"[\s\S]*?data-buff-id="ss_pass_crit_dyn"/)
  assert.match(html, /data-buff-group="skills"[\s\S]*?data-buff-id="sui_effcap_dyn"/)
  assert.doesNotMatch(html, /来源未确认的证据/)
})

test('仅窗口证据也不会因 origin=set 或触发角色误分组', async t => {
  const server = await componentServer(t)
  const { default: RowBuffCatalog } = await server.ssrLoadModule('/src/rotation/RowBuffCatalog.vue.test-client.js')
  const buffWindows = [
    { id: 'ylhc_p2', name: '羽落空尘之歌2件套·共鸣效率+10%', sourceChr: '', origin: 'set' },
    { id: 'ss_yanlan_ready_洛瑟菈', name: '穗穗·600芳菲：下次延奏授予烟岚', sourceChr: '穗穗', origin: 'set' },
    { id: 'ss_pass_crit_dyn', name: '穗穗固有·近水纳天光 该次攻击暴击率+80%', sourceChr: '穗穗', origin: 'set' },
    { id: 'sui_effcap_dyn', name: '穗穗·山河水境·层数上限：目标【霜渐效应】+3(15s)', sourceChr: '洛瑟菈', origin: 'set' },
    { id: 'ss_yanzou_deep', name: '穗穗延奏·全队全伤加深25%(30s)', sourceChr: '穗穗', sourceSkillName: '渌水盈盈', sourceRowIdx: 17, start: 7.58, end: 37.58 },
    { id: 'bx_outro_cond_deep', name: '绯雪延奏·对霜渐目标冷凝伤害加深20%(20s)', sourceChr: '绯雪', sourceSkillName: '挽雪照身', sourceRowIdx: 56, start: 28.07, end: 48.07 },
  ]
  const members = [{ key: '绯雪', name: '绯雪', slot: 'main' }, { key: '穗穗', name: '穗穗', slot: 'sub2', set: 'ylhc' }, { key: '洛瑟菈', name: '洛瑟菈', slot: 'sub1' }]
  const hits = [{ chr: '绯雪', t: 27.94, buffIds: ['ss_yanzou_deep'] }]
  const html = await renderToString(createSSRApp(RowBuffCatalog, { groups: {}, states: {}, names, members, hits, buffWindows, zoneLabels: {} }))
  assert.match(html, /data-buff-member="穗穗"[\s\S]*?data-buff-group="echo"[\s\S]*?data-buff-id="ylhc_p2"/)
  assert.match(html, /data-buff-member="穗穗"[\s\S]*?data-buff-group="skills"[\s\S]*?data-buff-id="ss_yanlan_ready_洛瑟菈"/)
  assert.match(html, /data-buff-member="穗穗"[\s\S]*?data-buff-group="core"[\s\S]*?data-buff-id="ss_pass_crit_dyn"/)
  assert.match(html, /data-buff-member="穗穗"[\s\S]*?data-buff-group="skills"[\s\S]*?data-buff-id="sui_effcap_dyn"/)
  assert.match(html, /class="is-skill"[^>]*data-buff-id="ss_yanzou_deep"/)
  assert.match(html, /class="is-inactive"[^>]*data-buff-id="bx_outro_cond_deep"/)
  assert.match(html, /第 18 步 · 穗穗 · 渌水盈盈/)
  assert.match(html, /第 57 步 · 绯雪 · 挽雪照身/)
  assert.doesNotMatch(html, /来源未确认的证据/)
})
