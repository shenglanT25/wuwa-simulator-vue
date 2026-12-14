import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { openEngine } from '../../_scripts/baseline/core.mjs'
import { createTeamStore } from '../src/team/teamStore.js'
import { createPlanStore } from '../src/plans/planStore.js'

function compare(result, legacy) {
  assert.equal(result.total, legacy.cum + (legacy.effTotal || 0))
  const signature = hits => hits.map(hit => [hit.sid, hit.t, hit.dmg, hit.mult, hit.buffIds])
  assert.deepEqual(signature(result.hits), signature(legacy.hits))
}

function comparePanel(panel, engine, key) {
  const source = JSON.parse(engine.run(`(() => {
    const key = ${JSON.stringify(key)}, base = CHARS[key];
    const top = weaponResoBuffs().filter(b => b.id.startsWith('wp:' + key + ':top:'));
    const sid = (SKILLS[key] || []).find(s => s.elem === base.elem && s.type === '普攻' && !s.scale && s.mult > 0).id;
    const details = Engine.Damage.hit(key, sid, top, whiteAtkOf(key), null, 1, 0);
    return JSON.stringify({ atk: details.atk, dmgMult: details.dmgMult, critExp: details.critExp, er: panelEROf(key, top) });
  })()`))
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`)
  assert.equal(panel.atk, source.atk)
  assert.equal(panel.er, source.er)
  close(1 + panel.elemBonus + panel.skill.普攻, source.dmgMult)
  close(1 + panel.effectiveCrit * (panel.cdm - 1), source.critExp)
}

test('预设五槽独立修改主副词条，面板及整轴逐击对拍，可原样撤销', async t => {
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_jin'), true, team.error.value)
  const { members, result: baseline } = team.current.value
  const { key, echo } = members[0]
  const draft = structuredClone(echo)
  const engine = await openEngine()
  engine.run("applyPlan('plan_jin'); CRIT_MODE = 'expect';")
  const match = () => {
    const current = team.current.value
    engine.run(`Object.assign(ECHO_CONFIG.jin, ${JSON.stringify(current.input.loadout.jin)});`)
    compare(current.result, JSON.parse(engine.run('JSON.stringify(runSimulation(currentAxis()))')))
    comparePanel(current.members[0].echo.panel, engine, key)
  }
  comparePanel(echo.panel, engine, key)
  draft.slots[0].main = '生命%'
  assert.equal(team.applyEchoLoadout(key, draft), true, team.error.value)
  match()
  const mainOnly = team.current.value
  assert.ok(mainOnly.members[0].echo.panel.atk < echo.panel.atk)
  assert.ok(mainOnly.members[0].echo.panel.life > echo.panel.life)
  draft.slots[4].subs[3] = { k: '攻击固定', t: 1 }
  assert.equal(team.applyEchoLoadout(key, draft), true, team.error.value)
  match()
  const changed = team.current.value
  assert.equal(changed.members[0].echo.panel.atk - mainOnly.members[0].echo.panel.atk, 10)
  assert.equal(mainOnly.input.loadout[key].slots[4].subs[3], '攻击固定')
  const row = baseline.rows.find(row => row.chr === key && row.direct > 0)
  t.diagnostic(`今折守第 ${row.rowIndex + 1} 步直伤 ${row.direct} → ${mainOnly.result.rows[row.rowIndex].direct} → ${changed.result.rows[row.rowIndex].direct}`)
  draft.slots[0].star = 3
  assert.equal(team.applyEchoLoadout(key, draft), false)
  assert.match(team.error.value, /总 COST/)
  assert.equal(team.current.value, changed)
  draft.slots[0].star = 1
  draft.slots[4].subs[3].t = 8
  assert.equal(team.applyEchoLoadout(key, draft), false)
  assert.match(team.error.value, /档位无效/)
  assert.equal(team.current.value, changed)
  assert.equal(team.applyEchoLoadout(key, null), true)
  assert.deepEqual(team.current.value.result, baseline)
})

test('导入轴卡保留原面板，修改词条后按原版回放并随方案导出及恢复', async t => {
  const team = createTeamStore()
  const file = '布兰特.erLow@c6.json'
  const text = readFileSync(new URL(`../../_scripts/baseline/rotations/${file}`, import.meta.url), 'utf8')
  let saved = null
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value } }
  const workspace = createPlanStore(team, () => storage)
  assert.equal(workspace.importFile(text, file), true, team.error.value)
  const { input, members, result: baseline } = team.current.value
  const { key, echo } = members[0]
  assert.equal(echo.baseSource, '导入轴卡')
  assert.deepEqual(echo.slots, input.cardPanels[key].spec.slots)
  const draft = structuredClone(echo)
  const index = draft.slots[0].subs.findIndex(sub => sub.k === '攻击%')
  assert.ok(index >= 0)
  draft.slots[0].subs[index].t = 1
  assert.equal(team.applyEchoLoadout(key, draft), true, team.error.value)
  const changed = team.current.value
  const engine = await openEngine()
  engine.installPanels(Object.values(input.cardPanels).map(panel => panel.spec))
  engine.setChain(key, input.cardChain.value)
  engine.run(`Object.assign(ECHO_CONFIG[${JSON.stringify(key)}], ${JSON.stringify(changed.input.loadout[key])});`)
  compare(changed.result, engine.runAxis(input.rows))
  comparePanel(changed.members[0].echo.panel, engine, key)
  assert.equal(changed.members[0].echo.panel.er, echo.panel.er)
  assert.notEqual(changed.result.total, baseline.total)
  const row = baseline.rows.find(row => row.direct > 0 && row.direct !== changed.result.rows[row.rowIndex].direct)
  t.diagnostic(`布兰特第 ${row.rowIndex + 1} 步直伤 ${row.direct} → ${changed.result.rows[row.rowIndex].direct}`)
  workspace.saveAs('词条对拍')
  const restored = createTeamStore()
  const restoredWorkspace = createPlanStore(restored, () => storage)
  assert.equal(restoredWorkspace.active.value, '词条对拍')
  assert.equal(restoredWorkspace.source.value, file)
  assert.deepEqual(restored.current.value, changed)
  assert.equal(restoredWorkspace.importFile(workspace.exportFile(), '词条对拍.json'), true)
  assert.deepEqual(restored.current.value, changed)
  assert.equal(restored.applyEchoLoadout(key, null), true)
  assert.deepEqual(restored.current.value.result, baseline)
  assert.deepEqual(restored.current.value.members[0].echo, echo)
})
