import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { openEngine } from '../../_scripts/baseline/core.mjs'
import { createPlanStore } from '../src/plans/planStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createTeamStore } from '../src/team/teamStore.js'

const signature = hits => hits.map(hit => [hit.rowIdx, hit.dmg, hit.buffIds, hit.mult])
function compare(result, legacy) {
  assert.equal(result.total, legacy.cum + (legacy.effTotal || 0))
  assert.deepEqual(signature(result.hits), signature(legacy.hits))
  assert.deepEqual(result.buffs, legacy.buffs)
}

function setup(preset) {
  const team = createTeamStore()
  if (preset) assert.ok(team.selectPreset(preset), team.error.value)
  const rotation = createRotationStore(team)
  const current = () => team.current.value
  const edit = (row, draft) => assert.equal(rotation.applyRowOverrides(row.key, draft), '')
  const hit = row => current().result.hits.find(hit => hit.rowIdx === row.rowIndex)
  return { team, rotation, current, edit, hit }
}

function legacyRun(legacy, changes) {
  return JSON.parse(legacy.run(`${changes}\nJSON.stringify(runSimulation(currentAxis()))`))
}

test('普通轴按原版使用倍率、次数和韶光，清空恢复自动', async t => {
  const { rotation, current, edit, hit } = setup('plan_jin')
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  legacy.run("applyPlan('plan_jin')")
  const row = rotation.rows.value.find(row => row.chr === 'jin' && row.skill === 'e42')
  const index = row.rowIndex
  const baseline = current()
  const auto = hit(row).shgSpend.use
  assert.ok(auto > 0)
  const witness = () => compare(current().result, legacyRun(legacy, 'LAST_RES = null;'))
  assert.equal(rotation.inspectSettings(index).settings.resource.used, auto)
  for (const [draft, patch] of [
    [{ mult: '123.5' }, { mult: 123.5 }],
    [{ times: '2' }, { times: 2 }],
    [{ res: '7' }, { res: 7 }],
  ]) {
    const damage = hit(row).dmg
    edit(row, draft)
    legacy.run(`Object.assign(axisState[${index}], ${JSON.stringify(patch)})`)
    witness()
    assert.notEqual(hit(row).dmg, damage)
    t.diagnostic(`第 ${index + 1} 步 ${Object.keys(draft)[0]}：${damage} → ${hit(row).dmg}`)
  }
  assert.equal(hit(row).shgSpend.use, 7)
  assert.equal(hit(row).shgSpend.manual, true)
  edit(row, { mult: '', times: '', res: '0' })
  assert.deepEqual(current().result, baseline.result)
  assert.equal(rotation.rows.value[index].key, row.key)
  assert.ok(current().input.rows.every((entry, i) => i === index || entry === baseline.input.rows[i]))
})

test('赞妮消耗留空与 0 区分，Buff 三态按原版计算并随方案恢复', async t => {
  const { team, rotation, current, edit, hit } = setup('plan_zanfei')
  const disk = new Map()
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) }
  const plans = createPlanStore(team, () => storage)
  plans.saveAs('逐行覆盖')
  const row = rotation.rows.value.find(row => row.chr === 'zan' && row.skill === 'z13')
  const i = row.rowIndex
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  legacy.run("applyPlan('plan_zanfei')")
  const baseline = current().result
  const damage = hit(row).dmg
  edit(row, { spend: '0' })
  compare(current().result, legacyRun(legacy, `axisState[${i}].spend = 0;`))
  assert.equal(hit(row).zf.spent, 0)
  assert.notEqual(hit(row).dmg, damage)
  t.diagnostic(`第 ${i + 1} 步 z13 消耗自动→0：${damage} → ${hit(row).dmg}`)
  edit(row, { spend: '' })
  assert.equal(current().input.rows[i].spend, null)
  assert.deepEqual(current().result, baseline)
  edit(row, { blazeBefore: '0', spend: '10' })
  const restoredBlaze = createTeamStore()
  createPlanStore(restoredBlaze, () => storage)
  assert.equal(restoredBlaze.current.value.input.rows[i].blazeBefore, 0)
  assert.equal(restoredBlaze.current.value.input.rows[i].spend, 10)
  assert.deepEqual(restoredBlaze.current.value.result, current().result)
  edit(row, { blazeBefore: null, spend: null })
  assert.deepEqual(current().result, baseline)
  const testRow = rotation.rows.value.find(row => row.chr === 'zan' && row.direct > 0)
  const j = testRow.rowIndex
  const buffId = 'set_yin_atk_guang'
  // 选原版候选中生效的常规增伤，再使用动态治疗套装的保底定义做强制开启。
  const offId = Object.values(rotation.inspectSettings(i).settings.buffs).flat()
    .find(buff => buff.live && buff.id === 'zan_talent_elem')?.id
  assert.equal(offId, 'zan_talent_elem')
  edit(row, { buffStates: { [offId]: 'off' } })
  compare(current().result, legacyRun(legacy, `axisState[${i}].spend = null; axisState[${i}].buffStates = {'${offId}':'off'};`))
  assert.ok(!hit(row).buffIds.includes(offId))
  assert.notEqual(hit(row).dmg, damage)
  assert.equal(rotation.inspectSettings(i).settings.states[offId], 'off')
  edit(testRow, { buffStates: { [buffId]: 'on' } })
  compare(current().result, legacyRun(legacy, `LAST_RES = runSimulation(currentAxis()); axisState[${j}].buffStates = {'${buffId}':'on'};`))
  assert.ok(hit(testRow).buffIds.includes(buffId))
  const restored = createTeamStore()
  createPlanStore(restored, () => storage)
  assert.deepEqual(restored.current.value, current())
  edit(row, { buffStates: {} })
  edit(testRow, { buffStates: {} })
  assert.deepEqual(current().result, baseline)
})

test('动态 Buff 强制开启使用原版上一轮定义，并从当前行起算', async t => {
  const { rotation, current, edit, hit } = setup('plan_jin')
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  const row = rotation.rows.value.find(row => row.chr === 'zhe' && row.skill === 'a01')
  const id = 'wp_dyn_on_zhe'
  const option = Object.values(rotation.inspectSettings(row.rowIndex).settings.buffs).flat().find(buff => buff.id === id)
  assert.equal(option?.state, 'auto')
  assert.equal(option?.live, false)
  const baseline = current().result
  edit(row, { buffStates: { [id]: 'on' } })
  compare(current().result, legacyRun(legacy, `applyPlan('plan_jin'); LAST_RES = runSimulation(currentAxis());
    axisState[${row.rowIndex}].buffStates = {'${id}':'on'};`))
  assert.ok(hit(row).buffIds.includes(id))
  assert.notEqual(hit(row).dmg, row.direct)
  t.diagnostic(`第 ${row.rowIndex + 1} 步强制开启动态 Buff：${row.direct} → ${hit(row).dmg}`)
  edit(row, { buffStates: {} })
  assert.deepEqual(current().result, baseline)
})

test('导入轴行条件覆盖全轴，清空继承，再留空时回落满足；前置交给原版', async t => {
  const { team, rotation, current, edit, hit } = setup()
  //  ★ parallel/dodge-consumers（2026-12-12）：载体从丹瑾换到吟霖（丹瑾【绯光】的门已改成真 `dodgeSuccess`
  //    窗口、`闪避反击` 条件术语退休成 `_deprecated`）。交互完全同形：吟霖 `缚罪标记` = `yl_pass_focus_dmg.cond`。
  const raw = readFileSync(new URL('../../_scripts/baseline/rotations/吟霖.ylFocusOff@c0.json', import.meta.url), 'utf8')
  assert.ok(team.importCard(raw), team.error.value)
  const card = JSON.parse(raw)
  const engine = await openEngine()
  engine.installPanels(card.panels.filter(p => p.specFrom !== 'echoConfig').map(p => p.spec))
  for (const panel of card.panels.filter(p => p.specFrom === 'echoConfig')) engine.useEchoConfig(panel.chr)
  engine.setChain(card.key, card.chain)
  const row = rotation.rows.value.find(row => row.skill === 'e11')
  const i = row.rowIndex
  const run = (draft, cond) => {
    const rows = card.rows.map((r, _rowIdx) => ({ ...r, _rowIdx, mult: null, times: 1, res: r.res || 0, note: r.note || '',
      ...(_rowIdx === i ? draft : {}) }))
    return JSON.parse(engine.run(`COND_GLOBAL = ${JSON.stringify(cond)}; axisState = ${JSON.stringify(rows)};
      JSON.stringify(runSimulation(axisState.map((r, i) => ({ ...r, cond: currentAxis()[i].cond }))))`))
  }
  const baseline = current().result
  assert.ok(team.applyCalculationSettings({ conditions: { 缚罪标记: 0 } }))
  assert.equal(hit(row).dmg, baseline.rows[i].direct)
  edit(row, { cond: '缚罪标记=1' })
  compare(current().result, run({ cond: { 缚罪标记: 1 } }, { 缚罪标记: 0 }))
  assert.ok(hit(row).buffIds.includes('yl_pass_focus_dmg'))
  assert.notEqual(hit(row).dmg, baseline.rows[i].direct)
  t.diagnostic(`第 ${i + 1} 步全轴 0→行内 1：${baseline.rows[i].direct} → ${hit(row).dmg}`)
  edit(row, { cond: '' })
  compare(current().result, run({ cond: {} }, { 缚罪标记: 0 }))
  assert.equal(hit(row).dmg, baseline.rows[i].direct)
  const beforeInvalid = current()
  assert.match(rotation.applyRowOverrides(row.key, { cond: '未知条件=12' }), /未识别/)
  assert.equal(current(), beforeInvalid)
  assert.ok(team.applyCalculationSettings({ conditions: {} }))
  edit(row, { flag: true })
  compare(current().result, run({ cond: {}, flag: true }, {}))
  assert.ok(hit(row).buffIds.includes('yl_pass_focus_dmg'))
  edit(row, { flag: false })
  assert.equal(hit(row).dmg, baseline.rows[i].direct)

  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  const input = { version: 1, team: { main: '莫宁', sub1: null, sub2: null }, rows: [
    { t: 0.5, chr: '莫宁', skill: '变1' }, { t: 1.5, chr: '莫宁', skill: 'a11' }, { t: 2.5, chr: '莫宁', skill: 'z21' },
  ] }
  assert.ok(team.restoreInput(input), team.error.value)
  const manual = rotation.rows.value.at(-1)
  // ★ B0（2026-12-11 · W-22 / W-01=A）：拆掉 `block` 之后「资源不足」只记账、不再把伤害归 0
  //   ⇒ 不填前置也**必须**按释放结算（改前这里断言 `dmg === 0`，那是 block 时代的读法）。
  //   判据不放宽：改成「与原版同输入逐位一致 + 前置列不再是门（0/不填同值）」。
  assert.ok(hit(manual).dmg > 0, 'W-22：不填前置也按释放结算')
  compare(current().result, legacyRun(legacy, `Object.assign(TEAM, ${JSON.stringify(input.team)}); ensureChar('莫宁');
    axisState = ${JSON.stringify(input.rows)}; LAST_RES = null;`))
  const noPreDmg = hit(manual).dmg
  edit(manual, { pre: '100' })
  compare(current().result, legacyRun(legacy, `Object.assign(TEAM, ${JSON.stringify(input.team)}); ensureChar('莫宁');
    axisState = ${JSON.stringify(input.rows)}; axisState[2].pre = 100; LAST_RES = null;`))
  assert.ok(hit(manual).dmg > 0)
  const preDmg = hit(manual).dmg
  edit(manual, { pre: '0' })
  assert.ok(Math.abs(hit(manual).dmg - noPreDmg) < 1e-9, 'W-22：前置列已不是门（0 与不填同值）')
  t.diagnostic(`莫宁 z21：不填前置 ${noPreDmg} / 前置 100 ${preDmg} / 前置 0 ${hit(manual).dmg}`)
})

test('J-117 蛰幻协同单段倍率在 Vue 轴行覆盖，默认、20 与 0 均保留三次协同', async t => {
  const team = createTeamStore()
  const input = { version: 1, team: { main: '坎特蕾拉', sub1: null, sub2: null }, rows: [
    { t: 1, chr: '坎特蕾拉', skill: 'a23', mult: null, times: 1, res: 0 },
  ] }
  assert.ok(team.restoreInput(input), team.error.value)
  const rotation = createRotationStore(team)
  const row = rotation.rows.value[0]
  const coops = () => team.current.value.result.hits.filter(hit => hit.sid === 'a23c')
  const settings = rotation.inspectSettings(0).settings
  assert.equal(settings.coopFollowUpCount, 3)
  assert.equal(settings.coopDefaultMult, 14.54)
  assert.equal(coops().length, 3)
  assert.ok(coops().every(hit => hit.rowIdx === 0))
  assert.ok(coops().every(hit => Math.abs(hit.mult - 14.54) < 1e-9))
  const bodyHit = () => team.current.value.result.hits.find(hit => hit.sid === 'a23')
  const bodyDamage = bodyHit().dmg
  t.diagnostic(`默认协同：${coops().map(hit => hit.mult).join('/')}，本体伤害 ${bodyDamage}`)

  assert.equal(rotation.applyRowOverrides(row.key, { coopMult: '20' }), '')
  assert.equal(coops().length, 3)
  assert.ok(coops().every(hit => Math.abs(hit.mult - 20) < 1e-9))
  assert.equal(bodyHit().dmg, bodyDamage)
  t.diagnostic(`手填 20：协同 ${coops().map(hit => hit.dmg).join('/')}，本体伤害仍 ${bodyHit().dmg}`)

  assert.equal(rotation.applyRowOverrides(row.key, { coopMult: '0' }), '')
  assert.equal(coops().length, 3)
  assert.ok(coops().every(hit => hit.mult === 0 && hit.dmg === 0))
  assert.equal(bodyHit().dmg, bodyDamage)

  assert.equal(rotation.applyRowOverrides(row.key, { coopMult: '' }), '')
  assert.equal(team.current.value.input.rows[0].coopMult, null)
  assert.ok(coops().every(hit => Math.abs(hit.mult - 14.54) < 1e-9))

  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  const plainInput = { version: 1, team: { main: '坎特蕾拉', sub1: null, sub2: null }, rows: [
    { t: 1, chr: '坎特蕾拉', skill: 'a01', mult: null, times: 1, res: 0 },
  ] }
  assert.ok(team.restoreInput(plainInput), team.error.value)
  const plain = rotation.rows.value[0]
  assert.equal(rotation.inspectSettings(0).settings.coopFollowUpCount, 0)
  const before = team.current.value
  assert.match(rotation.applyRowOverrides(plain.key, { coopMult: '20' }), /没有协同段/)
  assert.equal(team.current.value, before)
})

test('J-117 逐浪前三次协同段在 Vue 轴行覆盖，118.3 大段保持非协同', async t => {
  const team = createTeamStore()
  const input = { version: 1, team: { main: '坎特蕾拉', sub1: null, sub2: null }, rows: [
    { t: 1, chr: '坎特蕾拉', skill: '变11', mult: null, times: 1, res: 0 },
  ] }
  assert.ok(team.restoreInput(input), team.error.value)
  const rotation = createRotationStore(team)
  const row = rotation.rows.value[0]
  const hits = () => team.current.value.result.hits.filter(hit => hit.sid === '变11')
  const coops = () => hits().filter(hit => hit.coop)
  const body = () => hits().find(hit => hit.segmentIndex === 3)
  const settings = rotation.inspectSettings(0).settings
  assert.equal(settings.coopFollowUpCount, 3)
  assert.equal(settings.coopDefaultMult, 16.9)
  assert.equal(hits().length, 4)
  assert.deepEqual(coops().map(hit => hit.mult), [16.9, 16.9, 16.9])
  assert.equal(body().mult, 118.3)
  assert.equal(body().coop, false)
  const bodyDamage = body().dmg
  t.diagnostic(`逐浪默认：协同 ${coops().map(hit => hit.mult).join('/')}，大段 ${body().mult}%、coop=${body().coop}`)

  assert.equal(rotation.applyRowOverrides(row.key, { coopMult: '20' }), '')
  assert.equal(hits().length, 4)
  assert.deepEqual(coops().map(hit => hit.mult), [20, 20, 20])
  assert.equal(body().dmg, bodyDamage)
  assert.equal(body().coop, false)

  assert.equal(rotation.applyRowOverrides(row.key, { coopMult: '0' }), '')
  assert.equal(hits().length, 4)
  assert.deepEqual(coops().map(hit => hit.mult), [0, 0, 0])
  assert.ok(coops().every(hit => hit.dmg === 0))
  assert.equal(body().dmg, bodyDamage)
  assert.equal(body().coop, false)

  assert.equal(rotation.applyRowOverrides(row.key, { coopMult: '' }), '')
  assert.equal(team.current.value.input.rows[0].coopMult, null)
  assert.deepEqual(coops().map(hit => hit.mult), [16.9, 16.9, 16.9])
})
