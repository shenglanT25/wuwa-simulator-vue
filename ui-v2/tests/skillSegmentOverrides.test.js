import assert from 'node:assert/strict'
import test from 'node:test'
import { createTeamStore } from '../src/team/teamStore.js'
import { getPresetInput } from '../src/engine/bridge.js'
import { encodePlan, normalizePlanSnapshot, readPlan, readWorkspace } from '../src/plans/planFile.js'
import {
  createSkillSegmentOverrideStore, normalizeOverrideMap, overrideKeyOf, overrideSchema, overrideStorageKey,
  readOverrideText, splitOverrideKey, writeOverrideText,
} from '../src/rotation/skillSegmentOverrides.js'
import { useSkillSegmentOverrides } from '../src/rotation/useSkillSegmentOverrides.js'

// 技能帧表本地覆盖（parallel/skill-segments-frame-editor）：
// 存取/删除/损坏/导入导出 + 方案往返 + teamStore 注入与失败回滚。
// 判据取「值相等 + 明确报错文案」，不写死实现细节。

const table = () => ({
  fps: 60, status: 'video', calibrated: true,
  steps: [
    { id: 's1', name: '第1段', hit: 0, startFrame: 0, damageFrame: 9, endFrame: 24, cancelFromFrame: 15, cancelToFrame: 24 },
    { id: 's2', name: '第2段', hit: 1, startFrame: 24, damageFrame: 30, endFrame: 45, cancelFromFrame: 45, cancelToFrame: 45 },
  ],
  endFrame: 45, source: 'video:probe.mp4#frame1831', note: 'probe',
})

function memory(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    raw: () => values.get(overrideStorageKey) ?? null,
  }
}
const validateWithEngine = team => overrides => team.applySkillSegmentOverrides(overrides) ? '' : team.error.value

test('覆盖键：chr|code 双向解析，空值或含 | 一律拒绝', () => {
  assert.equal(overrideKeyOf('zan', 'z13'), 'zan|z13')
  assert.deepEqual(splitOverrideKey('漂泊者-衍射|e01'), { chr: '漂泊者-衍射', code: 'e01' })
  assert.equal(splitOverrideKey('zan'), null)
  assert.equal(splitOverrideKey('|z13'), null)
  assert.throws(() => overrideKeyOf('', 'z13'), /需要角色键与技能 id/)
  assert.throws(() => overrideKeyOf('zan|fei', 'z13'), /不能含 \|/)
})

test('保存/读取/删除/清空：写入 storage、带 updatedAt、删除后不再出现', () => {
  const storage = memory()
  const store = createSkillSegmentOverrideStore(() => storage)
  const saved = store.save('zan', 'z13', table())
  assert.deepEqual(Object.keys(saved), ['zan|z13'])
  assert.equal(saved['zan|z13'].segments.steps[1].damageFrame, 30)
  assert.ok(Number.isFinite(saved['zan|z13'].updatedAt))
  // 重新开一个仓库读同一份 storage ⇒ 读得到（刷新恢复）
  const reopened = createSkillSegmentOverrideStore(() => storage)
  assert.deepEqual(reopened.getAll(), saved)
  const removed = reopened.remove('zan', 'z13')
  assert.deepEqual(removed, {})
  assert.deepEqual(createSkillSegmentOverrideStore(() => storage).getAll(), {})
  storage.setItem(overrideStorageKey, writeOverrideText({ 'zan|z13': { segments: table() } }))
  assert.deepEqual(createSkillSegmentOverrideStore(() => storage).clear(), {})
})

test('损坏与不可用：明确报错，不静默吞；非法数据一个字段就能拦住', () => {
  const corrupt = createSkillSegmentOverrideStore(() => memory({ [overrideStorageKey]: 'not json' }))
  assert.throws(() => corrupt.load(), /本地技能帧表存档损坏（不是合法 JSON）/)
  const wrongSchema = createSkillSegmentOverrideStore(() => memory({ [overrideStorageKey]: '{"schema":"other"}' }))
  assert.throws(() => wrongSchema.load(), /存档格式不支持/)
  const badTable = createSkillSegmentOverrideStore(() => memory({
    [overrideStorageKey]: JSON.stringify({ schema: 'ww-skill-segment-overrides/1', overrides: { 'zan|z13': { segments: { ...table(), fps: 30 } } } }),
  }))
  assert.throws(() => badTable.load(), /本地技能帧表存档损坏：帧表覆盖无效（zan\|z13）：fps 仅支持 60/)
  assert.throws(() => createSkillSegmentOverrideStore(() => null).load(), /本地存储不可用/)
  assert.throws(() => createSkillSegmentOverrideStore(() => { throw new Error('denied') }).load(), /本地存储不可用（Error）/)
  const quota = memory()
  quota.setItem = () => { throw new Error('QuotaExceededError') }
  assert.throws(() => createSkillSegmentOverrideStore(() => quota).save('zan', 'z13', table()), /本地技能帧表写入失败（Error）/)
})

test('结构校验：危险键、非有限数、非 chr|code 键、非法帧表、超 2 MiB 全部拒绝', () => {
  assert.throws(() => normalizeOverrideMap([]), /必须是对象/)
  assert.throws(() => normalizeOverrideMap({ zan: { segments: table() } }), /键必须是 chr\|code/)
  assert.throws(() => normalizeOverrideMap(JSON.parse('{"__proto__":{"segments":{}}}')), /不支持的字段/)
  assert.throws(() => normalizeOverrideMap({ 'zan|z13': { segments: table(), updatedAt: Infinity } }), /updatedAt 必须是有限数字/)
  assert.throws(() => normalizeOverrideMap({ 'zan|z13': { segments: table() }, 'zan|z14': { segments: { ...table(), steps: [] } } }), /steps 必须是非空数组/)
  const huge = table()
  huge.note = 'x'.repeat(2 * 1024 * 1024 + 64)
  assert.throws(() => normalizeOverrideMap({ 'zan|z13': { segments: huge } }), /超过 2 MiB 上限/)
  // 合法表被深拷贝（改源对象不影响仓库里的副本）
  const source = table()
  const normalized = normalizeOverrideMap({ 'zan|z13': { segments: source } })
  source.steps[0].damageFrame = 999
  assert.equal(normalized['zan|z13'].segments.steps[0].damageFrame, 9)
})

test('全量导出/导入：合并同键（导入覆盖本机），坏文件明确报错', () => {
  const storage = memory()
  const store = createSkillSegmentOverrideStore(() => storage)
  store.save('zan', 'z13', table())
  const text = store.exportAll()
  const parsed = JSON.parse(text)
  assert.equal(parsed.schema, 'ww-skill-segment-overrides/1')
  assert.deepEqual(Object.keys(parsed.overrides), ['zan|z13'])

  const target = memory()
  const other = createSkillSegmentOverrideStore(() => target)
  other.save('fei', 'e11', table())
  const result = other.importAll(text)
  assert.equal(result.count, 1)
  assert.equal(result.replaced, 0)
  assert.deepEqual(Object.keys(result.overrides).sort(), ['fei|e11', 'zan|z13'])
  const again = other.importAll(text)
  assert.equal(again.replaced, 1)
  assert.equal(Object.keys(again.overrides).length, 2)

  assert.throws(() => readOverrideText('{"schema":"other","overrides":{}}'), /请选择技能帧表存档/)
  assert.throws(() => readOverrideText('[]'), /请选择技能帧表存档/)
  assert.throws(() => other.importAll('{"schema":"ww-skill-segment-overrides/1","overrides":{"zan|z13":{"segments":{"fps":60}}}}'), /帧表覆盖无效/)
})

test('方案/工作区往返：skillSegmentOverrides 原样带出带入，坏数据在导入时就被拒', () => {
  const overrides = { 'zan|z13': { segments: table(), updatedAt: 1736000000000 } }
  const input = { version: 1, rows: [{ t: 0, chr: 'zan', skill: 'z13' }], skillSegmentOverrides: overrides }
  const restored = readPlan(JSON.parse(encodePlan('帧表方案', { input, source: null })))
  assert.deepEqual(restored.input, input)

  const workspace = readWorkspace(JSON.stringify({ version: 1, active: null,
    plans: [{ name: '帧表方案', input, source: null }], draft: { input, source: null } }))
  assert.deepEqual(workspace.draft.input.skillSegmentOverrides, overrides)

  assert.throws(() => normalizePlanSnapshot({ input: { ...input, skillSegmentOverrides: { 'zan|z13': { segments: { ...table(), status: 'guess' } } } }, source: null }),
    /帧表覆盖无效（zan\|z13）：status 必须是/)
  assert.throws(() => normalizePlanSnapshot({ input: { ...input, skillSegmentOverrides: JSON.parse('{"__proto__":{"segments":{}}}') }, source: null }),
    /不支持的字段/)
  // 空表不写键（旧方案形状不变）
  const empty = normalizePlanSnapshot({ input: { ...input, skillSegmentOverrides: {} }, source: null })
  assert.equal(Object.hasOwn(empty.input, 'skillSegmentOverrides'), false)
})

test('teamStore：初始覆盖生效、update 写入字段、无覆盖不写键、失败回滚', () => {
  const preset = getPresetInput('plan_zanfei')
  const findZ13 = team => team.current.value.members.find(member => member.name === '赞妮')
    .skills.find(skill => skill.id === 'z13')
  // ① 无覆盖：字段不出现，段表仍是 data 原始（pending-video 全 0）
  const plain = createTeamStore()
  plain.selectPreset('plan_zanfei')
  assert.equal(Object.hasOwn(plain.current.value.input, 'skillSegmentOverrides'), false)
  assert.equal(findZ13(plain).segments.status, 'pending-video')

  // ② 初始覆盖：构造时就生效，且写进 input（随方案保存）
  const team = createTeamStore(null, { 'zan|z13': { segments: table() } })
  team.selectPreset('plan_zanfei')
  assert.deepEqual(findZ13(team).segments.steps.map(step => step.damageFrame), [9, 30])
  assert.deepEqual(Object.keys(team.current.value.input.skillSegmentOverrides), ['zan|z13'])

  // ③ 保存新覆盖 → 立即重算；传空表 → 字段被移除（回到 data 原始段表）
  assert.equal(team.applySkillSegmentOverrides({}), true)
  assert.equal(Object.hasOwn(team.current.value.input, 'skillSegmentOverrides'), false)
  assert.equal(findZ13(team).segments.status, 'pending-video')

  // ④ 坏覆盖（段数与 hits 不一致）：应用失败、内存态与 input 都保持上一次
  assert.equal(team.applySkillSegmentOverrides({ 'zan|z13': { segments: { ...table(), steps: table().steps.slice(0, 1) } } }), false)
  assert.match(team.error.value, /技能帧表覆盖无效：zan\|z13/)
  assert.equal(Object.hasOwn(team.current.value.input, 'skillSegmentOverrides'), false)
  assert.equal(findZ13(team).segments.status, 'pending-video')

  // ⑤ 方案里带着覆盖 ⇒ restoreInput 采纳为本机覆盖
  assert.equal(team.restoreInput({ ...preset, skillSegmentOverrides: { 'zan|z13': { segments: table() } } }), true)
  assert.deepEqual(findZ13(team).segments.steps.map(step => step.damageFrame), [9, 30])
  // ⑥ 方案里不带覆盖 ⇒ 保留本机这份
  assert.equal(team.restoreInput({ ...preset }), true)
  assert.deepEqual(findZ13(team).segments.steps.map(step => step.damageFrame), [9, 30])
})

test('useSkillSegmentOverrides：save/remove/import/export 返回文案，损坏存储只报错不中断', () => {
  const storage = memory({ [overrideStorageKey]: 'broken' })
  const api = useSkillSegmentOverrides(() => storage)
  assert.match(api.error.value, /存档损坏/)
  assert.deepEqual(api.getAll(), {})
  // 损坏的旧存档被 save 覆盖后恢复可用（写成功即清空错误）
  assert.equal(api.save('zan', 'z13', table()), '')
  assert.equal(api.error.value, '')
  assert.ok(api.overrideFor('zan', 'z13'))
  assert.equal(api.overrideFor('zan', 'z99'), null)
  const text = api.exportAll()
  assert.equal(api.remove('zan', 'z13'), '')
  assert.deepEqual(api.getAll(), {})
  const imported = api.importAll(text)
  assert.equal(imported.count, 1)
  assert.ok(api.overrideFor('zan', 'z13'))
  const failed = api.importAll('not json')
  assert.match(failed.error, /不是合法 JSON|Unexpected/)
  assert.equal(failed.count, 0)

  const blind = useSkillSegmentOverrides(() => null)
  assert.match(blind.error.value, /本地存储不可用/)
  assert.match(blind.save('zan', 'z13', table()), /本地存储不可用/)
  assert.deepEqual(blind.getAll(), {})
})

test('导入全部先过引擎：坏段数拒绝且 localStorage 逐字节不变', () => {
  const storage = memory()
  const api = useSkillSegmentOverrides(() => storage)
  api.save('zan', 'z13', table())
  const previous = api.getAll()
  const team = createTeamStore(null, previous)
  team.selectPreset('plan_zanfei')
  const before = storage.raw()
  const bad = { ...table(), steps: table().steps.slice(0, 1) }
  const rejected = api.importAll(writeOverrideText({ 'zan|z13': { segments: bad } }), validateWithEngine(team))
  assert.match(rejected.error, /技能帧表覆盖无效：zan\|z13/)
  assert.equal(rejected.count, 0)
  assert.equal(storage.raw(), before, '引擎拒绝时不得写入 localStorage')
  assert.deepEqual(api.getAll(), previous, '引擎拒绝时本机覆盖保持导入前')
  assert.deepEqual(team.current.value.input.skillSegmentOverrides, previous, '引擎拒绝时计算态保持导入前')

  const accepted = api.importAll(writeOverrideText({ 'zan|z13': { segments: table() } }), validateWithEngine(team))
  assert.equal(accepted.error, undefined)
  assert.equal(accepted.count, 1)
  assert.equal(accepted.replaced, 1)
  assert.ok(api.overrideFor('zan', 'z13'))
  assert.deepEqual(Object.keys(team.current.value.input.skillSegmentOverrides), ['zan|z13'])
})

test('导入全部：引擎接受但本地写入失败时回滚引擎，storage 保持原样', () => {
  const storage = memory()
  const api = useSkillSegmentOverrides(() => storage)
  const team = createTeamStore()
  team.selectPreset('plan_zanfei')
  const before = storage.raw()
  storage.setItem = () => { throw new Error('QuotaExceededError') }
  const result = api.importAll(writeOverrideText({ 'zan|z13': { segments: table() } }), validateWithEngine(team))
  assert.match(result.error, /本地技能帧表写入失败/)
  assert.equal(storage.raw(), before)
  assert.deepEqual(api.getAll(), {})
  assert.equal(Object.hasOwn(team.current.value.input, 'skillSegmentOverrides'), false, '写入失败必须把引擎回滚到导入前')
})

test('清空全部：引擎与 localStorage 同步清空；写入失败回滚引擎', () => {
  const storage = memory()
  const api = useSkillSegmentOverrides(() => storage)
  api.save('zan', 'z13', table())
  const team = createTeamStore(null, api.getAll())
  team.selectPreset('plan_zanfei')
  assert.ok(team.current.value.input.skillSegmentOverrides['zan|z13'])

  assert.equal(api.clear(validateWithEngine(team)), '')
  assert.deepEqual(api.getAll(), {})
  assert.deepEqual(JSON.parse(storage.raw()).overrides, {})
  assert.equal(Object.hasOwn(team.current.value.input, 'skillSegmentOverrides'), false)

  api.save('zan', 'z13', table())
  assert.equal(team.applySkillSegmentOverrides(api.getAll()), true)
  storage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.match(api.clear(validateWithEngine(team)), /本地技能帧表写入失败/)
  assert.ok(api.overrideFor('zan', 'z13'), '清空写入失败时本机覆盖仍在')
  assert.ok(team.current.value.input.skillSegmentOverrides['zan|z13'], '清空写入失败时引擎覆盖仍在')
})

test('单表保存：候选先过引擎，拒绝时 storage 与计算态都不变', () => {
  const storage = memory()
  const api = useSkillSegmentOverrides(() => storage)
  api.save('zan', 'z13', table())
  const previous = api.getAll()
  const team = createTeamStore(null, previous)
  team.selectPreset('plan_zanfei')
  const before = storage.raw()
  const bad = { ...table(), steps: table().steps.slice(0, 1) }

  const message = api.save('zan', 'z13', bad, validateWithEngine(team))
  assert.match(message, /技能帧表覆盖无效：zan\|z13/)
  assert.equal(storage.raw(), before, '引擎拒绝时不得写入 localStorage')
  assert.deepEqual(api.getAll(), previous, '引擎拒绝时本机覆盖保持保存前')
  assert.deepEqual(team.current.value.input.skillSegmentOverrides, previous, '引擎拒绝时计算态保持保存前')
})

test('单表保存：引擎接受后落盘；写入失败回滚引擎并保留原存档', () => {
  const storage = memory()
  const api = useSkillSegmentOverrides(() => storage)
  api.save('zan', 'z13', table())
  const previous = api.getAll()
  const team = createTeamStore(null, previous)
  team.selectPreset('plan_zanfei')
  const changed = { ...table(), note: 'single-save-committed' }

  assert.equal(api.save('zan', 'z13', changed, validateWithEngine(team)), '')
  assert.equal(JSON.parse(storage.raw()).overrides['zan|z13'].segments.note, 'single-save-committed')
  assert.equal(team.current.value.input.skillSegmentOverrides['zan|z13'].segments.note, 'single-save-committed')

  const before = storage.raw()
  const setItem = storage.setItem
  storage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.match(api.save('zan', 'z13', { ...changed, note: 'must-rollback' }, validateWithEngine(team)), /本地技能帧表写入失败/)
  storage.setItem = setItem
  assert.equal(storage.raw(), before, '写入失败时 localStorage 保持原样')
  assert.equal(api.overrideFor('zan', 'z13').segments.note, 'single-save-committed')
  assert.equal(team.current.value.input.skillSegmentOverrides['zan|z13'].segments.note, 'single-save-committed', '写入失败必须回滚引擎')
})

test('启动损坏存档：逐键诊断、保留合法子表与原文字，不自动写盘', () => {
  const raw = JSON.stringify({ schema: overrideSchema, overrides: {
    'zan|z13': { segments: table() },
    'bad-key': { segments: table() },
    'fei|e11': { segments: { ...table(), fps: 30 } },
  } })
  const storage = memory({ [overrideStorageKey]: raw })
  const api = useSkillSegmentOverrides(() => storage)

  assert.equal(storage.raw(), raw, '启动诊断不得改写 localStorage')
  assert.deepEqual(Object.keys(api.getAll()), ['zan|z13'], '合法坏键旁的覆盖继续可用')
  assert.equal(api.diagnostic.value.storageKey, overrideStorageKey)
  assert.equal(api.diagnostic.value.raw, raw, '诊断保留原文')
  assert.deepEqual(api.diagnostic.value.issues.map(issue => issue.key), ['bad-key', 'fei|e11'])
  assert.match(api.error.value, /bad-key/)
  assert.match(api.error.value, /fei\|e11/)
})

test('损坏存档修复：显式移除坏键并保留合法项；拒绝或写失败都不落盘', () => {
  const raw = JSON.stringify({ schema: overrideSchema, overrides: {
    'zan|z13': { segments: table() },
    'bad-key': { segments: table() },
  } })
  const storage = memory({ [overrideStorageKey]: raw })
  const api = useSkillSegmentOverrides(() => storage)
  const team = createTeamStore(null, api.getAll())
  team.selectPreset('plan_zanfei')

  assert.equal(api.repair(() => '引擎拒绝修复'), '引擎拒绝修复')
  assert.equal(storage.raw(), raw)
  assert.equal(api.diagnostic.value.issues[0].key, 'bad-key')

  const setItem = storage.setItem
  storage.setItem = () => { throw new Error('QuotaExceededError') }
  assert.match(api.repair(validateWithEngine(team)), /本地技能帧表写入失败/)
  storage.setItem = setItem
  assert.equal(storage.raw(), raw)
  assert.equal(api.diagnostic.value.issues[0].key, 'bad-key')

  assert.equal(api.repair(validateWithEngine(team)), '')
  assert.deepEqual(Object.keys(JSON.parse(storage.raw()).overrides), ['zan|z13'])
  assert.deepEqual(Object.keys(api.getAll()), ['zan|z13'])
  assert.equal(api.diagnostic.value, null)
  assert.equal(api.error.value, '')
})

test('损坏存档无法解析时点名存储键，只允许清空，不谎称可修复', () => {
  const storage = memory({ [overrideStorageKey]: 'broken' })
  const api = useSkillSegmentOverrides(() => storage)
  assert.deepEqual(api.diagnostic.value.issues.map(issue => issue.key), [overrideStorageKey])
  assert.equal(api.diagnostic.value.issues[0].repairable, false)
  assert.equal(api.diagnostic.value.raw, 'broken')
  assert.match(api.repair(), /无法自动修复，请清空后重新导入/)
  assert.equal(storage.raw(), 'broken')
})