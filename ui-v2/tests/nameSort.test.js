import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { NAME_PINYIN } from '../src/team/namePinyin.js'
import { compareByName, groupByInitial, groupCharacters, groupMonsters, pinyinInitial } from '../src/team/nameSort.js'

const names = items => items.map(item => typeof item === 'string' ? item : item.name)

function costGroups(html) {
  return [...html.matchAll(/<optgroup label="([^"]+)"[^>]*>([\s\S]*?)<\/optgroup>/g)]
    .filter(([, label]) => /^(?:1C|3C|4C|Cost 未知)$/.test(label))
    .map(([, label, body]) => ({ label, values: [...body.matchAll(/<option value="([^"]*)"/g)].map(match => match[1]) }))
}

test('拼音首字母来自静态索引，未知名称归 #', () => {
  assert.equal(pinyinInitial('赞妮'), 'Z')
  assert.equal(pinyinInitial('今汐'), 'J')
  assert.equal(pinyinInitial('陆·赫斯'), 'L')
  assert.equal(pinyinInitial('嚣风戏猿'), 'X', '人工复核项不能落回 pinyin-pro 的误读 ao')
  assert.equal(pinyinInitial('不存在的名称'), '#')
  assert.equal(pinyinInitial(''), '#')
})

test('compareByName 按 A-Z 排序、未知最后且同拼音稳定', () => {
  const input = ['赞妮', '未知甲', '菲比', '今汐', '阿嗞嗞', '未知乙']
  assert.deepEqual([...input].sort(compareByName), ['阿嗞嗞', '菲比', '今汐', '赞妮', '未知甲', '未知乙'])
  const tied = [{ name: '赞妮', id: 1 }, { name: '赞妮', id: 2 }, { name: '今汐', id: 3 }]
  assert.deepEqual([...tied].sort(compareByName).map(item => item.id), [3, 1, 2])
})

test('groupByInitial 的组顺序与组内顺序都稳定', () => {
  const groups = groupByInitial(['赞妮', '未知甲', '菲比', '今汐', '阿嗞嗞', '赞妮'])
  assert.deepEqual(groups.map(group => group.initial), ['A', 'F', 'J', 'Z', '#'])
  assert.deepEqual(names(groups.find(group => group.initial === 'Z').items), ['赞妮', '赞妮'])
  assert.deepEqual(names(groups.find(group => group.initial === '#').items), ['未知甲'])
})

test('角色先按指定属性顺序分组，组内按拼音且未知属性最后', () => {
  const characters = [
    { name: '赞妮', element: '衍射' }, { name: '菲比', element: '衍射' },
    { name: '气动角色', element: '气动' }, { name: '导电角色', element: '导电' },
    { name: '热熔角色', element: '热熔' }, { name: '冷凝角色', element: '冷凝' },
    { name: '湮灭角色', element: '湮灭' },
    { name: '无属性', element: '' }, { name: '怪属性', element: '未登记属性' },
  ]
  const groups = groupCharacters(characters)
  assert.deepEqual(groups.map(group => group.element), ['衍射', '气动', '导电', '热熔', '冷凝', '湮灭', '未知'])
  assert.deepEqual(names(groups[0].items), ['菲比', '赞妮'])
  assert.deepEqual(names(groups.at(-1).items), ['无属性', '怪属性'])
})

test('生产 catalog 的角色属性全部落进真实六属性，未知 0 条', t => {
  const { catalog } = createTeamStore()
  const groups = groupCharacters(catalog.characters)
  assert.deepEqual(groups.map(group => group.element), ['衍射', '气动', '导电', '热熔', '冷凝', '湮灭'])
  assert.equal(groups.reduce((total, group) => total + group.items.length, 0), catalog.characters.length)
  for (const group of groups) {
    const ordered = [...group.items].sort(compareByName)
    assert.deepEqual(names(group.items), names(ordered), `${group.element} 组内必须按拼音 A-Z`)
  }
  t.diagnostic(`角色 ${catalog.characters.length} 人按属性分组：${groups.map(group => `${group.element} ${group.items.length}`).join(' / ')}`)
})

test('怪物先按 1C/3C/4C/未知分组，同 Cost 内按拼音', () => {
  const monsters = [
    { name: '未知 Cost', cost: null }, { name: '四成本', cost: 4 },
    { name: '三成本', cost: '3' }, { name: '天演溯心', cost: 1 },
    { name: '哀声鸷', cost: 1 }, { name: '先锋幼岩', cost: 1 },
  ]
  const groups = groupMonsters(monsters)
  assert.deepEqual(groups.map(group => group.label), ['1C', '3C', '4C', 'Cost 未知'])
  assert.deepEqual(names(groups[0].items), ['哀声鸷', '天演溯心', '先锋幼岩'])
  assert.deepEqual(names(groups.at(-1).items), ['未知 Cost'])
})

test('静态索引覆盖当前角色、全部武器与怪物名称', t => {
  const { catalog } = createTeamStore()
  const weaponSource = readFileSync(new URL('../../data/武器-数据.js', import.meta.url), 'utf8')
  const weaponDb = JSON.parse(weaponSource.match(/window\.DATA_WEAPON_DB = (\{.*\});/s)[1])
  const currentNames = [
    ...catalog.characters.map(char => char.name),
    ...Object.values(weaponDb).flatMap(rows => rows.map(row => row.n)),
    ...catalog.monsters.map(monster => monster.name),
  ].filter(Boolean)
  const missing = [...new Set(currentNames.filter(name => !NAME_PINYIN[name]))]
  assert.deepEqual(missing, [])
  assert.equal(NAME_PINYIN[''], undefined)
  t.diagnostic(`静态索引 ${Object.keys(NAME_PINYIN).length} 条；当前角色 ${catalog.characters.length}、怪物 ${catalog.monsters.length}、武器 ${Object.values(weaponDb).flat().length} 条，缺失 0`)
})

test('角色与武器下拉使用原生 optgroup，字母前缀正确且当前选中武器不丢', async t => {
  const server = await componentServer(t)
  const { default: Card } = await server.ssrLoadModule('/src/team/CharSlotCard.vue')
  const member = {
    key: 'zan', name: '赞妮', slot: 'main', chain: 0, weaponName: '旧存档武器', weapon: 1,
    weapons: ['千古洑流', '焰光裁定', '时和岁稔'], set: '', first4c: '', echoes: [],
  }
  const catalog = {
    characters: [
      { key: 'zan', name: '赞妮', element: '衍射' }, { key: 'fei', name: '菲比', element: '衍射' },
      { key: 'jin', name: '今汐', element: '气动' }, { key: 'unknown', name: '无属性' },
    ],
    sets: [],
  }
  const html = await renderToString(createSSRApp(Card, { member, catalog, members: [member] }))
  assert.match(html, /<select[^>]*><!--[\s\S]*?<optgroup label="衍射">/)
  assert.match(html, /<optgroup label="气动">/)
  assert.match(html, /<optgroup label="未知">/)
  assert.ok(html.indexOf('label="衍射"') < html.indexOf('label="气动"'))
  assert.ok(html.indexOf('label="气动"') < html.indexOf('label="未知"'))
  assert.match(html, /F · 菲比/)
  assert.match(html, /Z · 赞妮/)
  assert.match(html, /<optgroup label="Q">/)
  assert.match(html, /Q · 千古洑流/)
  assert.match(html, /<optgroup label="#">/)
  assert.match(html, /# · 旧存档武器/, '已选武器即使不在当前候选列表也必须保留')
  assert.match(html, /<option value="旧存档武器"># · 旧存档武器<\/option>/)
  assert.match(html, /<option value="千古洑流">Q · 千古洑流<\/option>/)
  assert.doesNotMatch(html, /role="listbox"/, '390px 窄屏继续使用原生 select')
})

test('390px 手机抽屉继续使用原生 select，打开后角色/武器分组可用', async t => {
  const server = await componentServer(t)
  const { default: Drawer } = await server.ssrLoadModule('/src/layout/MobileNavDrawer.vue.test-client.js')
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'matchMedia', previous)
    else delete globalThis.matchMedia
  })
  const member = {
    key: 'zan', name: '赞妮', slot: 'main', chain: 0, weaponName: '旧存档武器', weapon: 1,
    weapons: ['千古洑流'], set: '', first4c: '', echoes: [],
  }
  const catalog = {
    characters: [{ key: 'zan', name: '赞妮', element: '衍射' }, { key: 'fei', name: '菲比', element: '衍射' }],
    sets: [], echo: [],
  }
  const loadouts = []
  const find = mountComponent(t, Drawer, { members: [member], catalog, applyEcho() {}, onLoadout: (...args) => loadouts.push(args) })
  const opener = find(node => node.tag === 'button' && node.props['data-avatar'] === 'main')
  opener.props.onClick({ currentTarget: opener })
  await nextTick()
  const dialog = find(node => node.tag === 'dialog')
  assert.equal(dialog.open, true)
  assert.ok(find(node => node.tag === 'p' && node.text.includes('角色按属性、武器按拼音分组')))
  const characterSelect = find(node => node.tag === 'select' && node.props.value === 'zan')
  const weaponSelect = find(node => node.tag === 'select' && node.props.value === '旧存档武器')
  assert.deepEqual(characterSelect.children.filter(node => node.tag === 'optgroup').map(node => node.props.label), ['衍射'])
  assert.deepEqual(weaponSelect.children.filter(node => node.tag === 'optgroup').map(node => node.props.label), ['Q', '#'])
  assert.ok(weaponSelect.children.flatMap(node => node.children).some(node => node.tag === 'option' && node.props.value === '旧存档武器'))
  assert.equal(characterSelect.props.role, undefined)
  assert.equal(weaponSelect.props.role, undefined)
  weaponSelect.props.onChange({ target: { value: '千古洑流' } })
  assert.deepEqual(loadouts, [['zan', 'weaponName', '千古洑流']], '字母前缀只用于展示，提交值仍是原始武器名')
})

test('单目标与多怪队列共用 Cost 分组和拼音顺序，缺失的当前目标仍可见', async t => {
  const server = await componentServer(t)
  const { default: Single } = await server.ssrLoadModule('/src/calculation/SingleTargetSettings.vue')
  const { default: Queue } = await server.ssrLoadModule('/src/calculation/MonsterQueueEntry.vue')
  const catalog = {
    monsters: [
      { monId: 'm4', name: '先锋幼岩', cost: 4, tier: '轻波级' },
      { monId: 'm1b', name: '哀声鸷', cost: 1, tier: '轻波级' },
      { monId: 'm3', name: '浮灵偶', cost: 3, tier: '巨浪级' },
      { monId: 'm1a', name: '惊蛰猎手', cost: 1, tier: '轻波级' },
      { monId: 'mu', name: '未知 Cost', cost: null, tier: '' },
    ],
    monsterTiers: [], targetDefaults: { resist: {}, monId: 'default' },
    axisInputs: [{ key: 'targetTier', opts: [] }],
  }
  const draft = { source: 'missing-mon', name: '旧目标', cost: 1, tier: '', tierGate: 1, resist: {} }
  const single = await renderToString(createSSRApp(Single, { draft, catalog }))
  const queue = await renderToString(createSSRApp(Queue, { draft, catalog, index: 0 }))
  assert.deepEqual(costGroups(single), costGroups(queue))
  assert.deepEqual(costGroups(single).map(group => group.label), ['1C', '3C', '4C', 'Cost 未知'])
  assert.deepEqual(costGroups(single)[0].values, ['m1b', 'm1a'])
  assert.match(single, /value="missing-mon"[^>]*>旧目标（不在当前怪物表）/)
  assert.match(queue, /value="missing-mon"[^>]*>旧目标（不在当前怪物表）/)
  assert.match(single, /A · 哀声鸷/)
  assert.match(queue, /J · 惊蛰猎手/)
})
