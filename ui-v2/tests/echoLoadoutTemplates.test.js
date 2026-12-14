import assert from 'node:assert/strict'
import test from 'node:test'
import { createTeamStore } from '../src/team/teamStore.js'
import { createEchoLoadoutTemplateStore, echoLoadoutTemplateStorageKey, extractSubsFromLoadoutTemplate } from '../src/team/echoLoadoutTemplates.js'
import { createEchoSubTemplateStore } from '../src/team/echoSubTemplates.js'

function memory() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}
const clone = value => JSON.parse(JSON.stringify(value))

function fixture() {
  const team = createTeamStore()
  const member = team.current.value.members[0]
  const draft = clone(member.echo)
  draft.slots[0].subs = [{ k: '攻击%', t: 5 }]
  draft.subTier = 3
  draft.fixedAtk = true
  return { team, member, draft, options: team.catalog.echo }
}

test('主副词条模板持久化五槽主副词条与档位设置', () => {
  const disk = memory()
  const store = createEchoLoadoutTemplateStore(() => disk)
  const { draft } = fixture()
  store.save(draft, '  我的主副词条  ', '测试套装')
  const first = store.list().templates[0]
  assert.equal(first.name, '我的主副词条')
  assert.equal(first.setName, '测试套装')
  assert.equal(first.slots.length, 5)
  assert.deepEqual(first.slots[0], {
    star: draft.slots[0].star, main: draft.slots[0].main, ...(draft.slots[0].mainValue != null ? { mainValue: draft.slots[0].mainValue } : {}),
    ...(draft.slots[0].echoName ? { echoName: draft.slots[0].echoName } : {}), subs: [{ k: '攻击%', t: 5 }],
  })
  assert.equal(first.subTier, 3)
  assert.equal(first.fixedAtk, true)
  assert.equal('character' in first, false)
  assert.equal('team' in first, false)
  const diskEntry = JSON.parse(disk.getItem(echoLoadoutTemplateStorageKey))[0]
  assert.equal(diskEntry.id, first.id)
  assert.match(diskEntry.slots[0].main, /./)
  store.rename(first.id, '新名称')
  assert.equal(store.list().templates[0].name, '新名称')
  store.remove(first.id)
  assert.deepEqual(store.list().templates, [])
  assert.throws(() => store.remove(first.id), /不存在/)
})

test('套用主副词条模板只写入草稿槽位，不修改原成员配装', () => {
  const { member, draft, options } = fixture()
  const star = options.stars.find(item => item.cost === draft.slots[0].star)
  const replacement = star.mains.find(item => item.k !== draft.slots[0].main).k
  draft.slots[0].main = replacement
  const template = clone(draft)
  const store = createEchoLoadoutTemplateStore(memory)
  const current = clone(member.echo)
  const before = JSON.stringify(current)
  const result = store.apply(template, current, options)
  assert.equal(JSON.stringify(current), before)
  assert.equal(result.draft.slots[0].main, replacement)
  assert.deepEqual(result.draft.slots[0].subs, [{ k: '攻击%', t: 5 }])
  assert.equal(result.draft.subTier, 3)
  assert.throws(() => store.apply({ ...template, slots: template.slots.slice(1) }, current, options), /需要 5 个声骸槽/)
})

test('副词条模板可以从主副词条模板仅提取副词条生成', () => {
  const { member, draft, options } = fixture()
  const disk = memory()
  const fullStore = createEchoLoadoutTemplateStore(() => disk)
  fullStore.save(draft, '完整模板')
  const full = fullStore.list().templates[0]
  const subDraft = extractSubsFromLoadoutTemplate(full)
  assert.equal(subDraft.slots.length, 5)
  assert.deepEqual(Object.keys(subDraft.slots[0]), ['subs'])
  assert.deepEqual(subDraft.slots[0].subs, [{ k: '攻击%', t: 5 }])
  assert.equal('main' in subDraft.slots[0], false)
  const subStore = createEchoSubTemplateStore(() => disk)
  subStore.save(subDraft, '仅副词条', full.setName)
  const sub = subStore.list().templates[0]
  assert.equal(sub.name, '仅副词条')
  assert.equal(sub.slots.length, 5)
  assert.deepEqual(Object.keys(sub.slots[0]), ['subs'])
  assert.deepEqual(sub.slots[0].subs, [{ k: '攻击%', t: 5 }])
  const applied = subStore.apply(sub, clone(member.echo), options)
  assert.equal(applied.draft.slots[0].main, member.echo.slots[0].main)
  assert.deepEqual(applied.draft.slots[0].subs, [{ k: '攻击%', t: 5 }])
})

test('主副词条模板存储损坏与不可用安全降级', () => {
  const { draft } = fixture()
  const store = createEchoLoadoutTemplateStore(() => null)
  assert.match(store.list().error, /读取失败/)
  assert.throws(() => store.save({ slots: [] }, '模板'), /缺少主副词条声骸槽/)
  assert.throws(() => store.save(draft, '模板'), /未提供本地存储/)
  const broken = memory()
  broken.setItem(echoLoadoutTemplateStorageKey, '{')
  assert.match(createEchoLoadoutTemplateStore(() => broken).list().error, /读取失败/)
})
