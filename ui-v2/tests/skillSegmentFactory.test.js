import assert from 'node:assert/strict'
import test from 'node:test'
import createLegacy from '#legacyFactory'
import { getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'

// 工厂注入（parallel/skill-segments-frame-editor）：`build/factorySource.js` 的 `applySkillSegmentOverrides`。
// 判据：① teamView 与 calculate 读的是**同一份**覆盖后的段表；② 覆盖必须在 ensureChar/loadSkillsFor 之前；
//      ③ 无覆盖 / 覆盖但三重闸不满足 ⇒ 逐位不变；④ 覆盖删掉后按原引用还原（同一 createLegacy 实例）。

const frameTable = () => ({
  fps: 60, status: 'video', calibrated: true,
  steps: [
    { id: 's1', name: '第1段', hit: 0, startFrame: 0, damageFrame: 9, endFrame: 24, cancelFromFrame: 15, cancelToFrame: 24 },
    { id: 's2', name: '第2段', hit: 1, startFrame: 24, damageFrame: 30, endFrame: 45, cancelFromFrame: 45, cancelToFrame: 45 },
  ],
  endFrame: 45, source: 'video:probe.mp4#frame1831', note: 'probe',
})
const overrides = () => ({ 'zan|z13': { segments: frameTable(), updatedAt: 1736000000000 } })
const preset = () => getPresetInput('plan_zanfei')
const z13Of = team => team.find(member => member.name === '赞妮').skills.find(skill => skill.id === 'z13')
const lastRow = (result, index) => result.hits.filter(hit => hit.rowIdx === index)

test('teamView 读覆盖后的段表：帧位来自本机覆盖，hits 倍率一位不动', () => {
  const base = preset()
  const before = z13Of(getTeamView(base))
  assert.equal(before.segments.status, 'pending-video')
  assert.deepEqual(before.hits, [135.2, 262.43])
  const after = z13Of(getTeamView({ ...base, skillSegmentOverrides: overrides() }))
  assert.equal(after.segments.status, 'video')
  assert.equal(after.segments.calibrated, true)
  assert.deepEqual(after.segments.steps.map(step => step.damageFrame), [9, 30])
  assert.deepEqual(after.hits, before.hits, 'hits 是倍率真源，覆盖不许改它')
})

test('calculate 也读同一份覆盖：段模式按 damageFrame/60 拆段，动作起点行 0 伤', () => {
  const base = preset()
  const rows = [...base.rows, { t: 60, chr: 'zan', skill: 'z13', mult: null, times: 1, res: 0, segPlan: {} }]
  const rowIndex = rows.length - 1
  const seg = simulateAxis({ ...base, rows, axisInputs: { ...(base.axisInputs ?? {}), segMode: 1 }, skillSegmentOverrides: overrides() })
  const hits = lastRow(seg, rowIndex)
  assert.equal(hits.length, 3, '动作起点 1 条 + 2 段')
  assert.equal(hits[0].segAction, true)
  assert.equal(hits[0].dmg, 0)
  assert.deepEqual(hits.slice(1).map(hit => hit.t), [60.15, 60.5])
  assert.deepEqual(hits.slice(1).map(hit => hit.segmentIndex), [0, 1])
  // 段账本合计 = 本行直伤（UI 的 row.direct 就是这些段之和）
  const sum = hits.slice(1).reduce((total, hit) => total + hit.dmg, 0)
  assert.equal(seg.rows[rowIndex].direct, sum)
  // 帧位来自覆盖：9 帧 = 0.15s、30 帧 = 0.5s（若覆盖没在 loadSkillsFor 之前生效，这里只会有一条聚合命中）
  assert.equal(seg.rows[rowIndex].hitIndexes.length, 3)
})

test('无覆盖、空覆盖、覆盖但三重闸不满足：三种输入逐位不变', () => {
  const base = preset()
  const reference = simulateAxis(base)
  const empty = simulateAxis({ ...base, skillSegmentOverrides: {} })
  assert.equal(JSON.stringify(empty), JSON.stringify(reference))
  // 有覆盖但没有 segMode / 没有 segPlan ⇒ 仍走旧聚合路径
  const rows = [...base.rows, { t: 60, chr: 'zan', skill: 'z13', mult: null, times: 1, res: 0 }]
  const plain = simulateAxis({ ...base, rows })
  const overridden = simulateAxis({ ...base, rows, skillSegmentOverrides: overrides() })
  assert.equal(JSON.stringify(overridden), JSON.stringify(plain))
  assert.equal(lastRow(overridden, rows.length - 1).length, 1)
})

test('同一 createLegacy 实例：覆盖删掉后按原引用还原（恢复默认 = 重新读 data）', () => {
  const engine = createLegacy()
  const team = preset().team
  const status = input => z13Of(engine.teamView(input)).segments.status
  assert.equal(status({ team }), 'pending-video')
  const applied = z13Of(engine.teamView({ team, skillSegmentOverrides: overrides() }))
  assert.deepEqual(applied.segments.steps.map(step => step.damageFrame), [9, 30])
  // 同一实例再 applyInput 一遍（不带覆盖）⇒ 段表回到 data 原值，不是残留的覆盖
  assert.equal(status({ team }), 'pending-video')
  // 换一份覆盖：旧键先还原、新键再生效
  const other = { 'zan|z13': { segments: { ...frameTable(), steps: frameTable().steps.map(step => ({ ...step, damageFrame: step.hit === 0 ? 6 : 12, startFrame: step.hit === 0 ? 0 : 12, endFrame: step.hit === 0 ? 12 : 20, cancelFromFrame: step.hit === 0 ? 12 : 20, cancelToFrame: step.hit === 0 ? 12 : 20 })), endFrame: 20 } } }
  assert.deepEqual(z13Of(engine.teamView({ team, skillSegmentOverrides: other })).segments.steps.map(step => step.damageFrame), [6, 12])
  assert.equal(status({ team }), 'pending-video')
})

test('bridge 与工厂双层拒绝：坏覆盖 / 未知技能 / 段数不一致都不许进计算', () => {
  const base = preset()
  const rows = [...base.rows, { t: 60, chr: 'zan', skill: 'z13', mult: null, times: 1, res: 0 }]
  assert.throws(() => simulateAxis({ ...base, rows, skillSegmentOverrides: { 'zan|z13': { segments: { ...frameTable(), fps: 30 } } } }),
    /skillSegmentOverrides 无效：帧表覆盖无效（zan\|z13）：fps 仅支持 60/)
  assert.throws(() => simulateAxis({ ...base, rows, skillSegmentOverrides: { 'zan|nope': { segments: frameTable() } } }),
    /技能帧表覆盖找不到技能：zan\|nope/)
  assert.throws(() => simulateAxis({ ...base, rows, skillSegmentOverrides: { 'zan|z13': { segments: { ...frameTable(), steps: frameTable().steps.slice(0, 1) } } } }),
    /技能帧表覆盖无效：zan\|z13/)
  assert.throws(() => simulateAxis({ ...base, rows, skillSegmentOverrides: [] }), /skillSegmentOverrides 无效/)
})