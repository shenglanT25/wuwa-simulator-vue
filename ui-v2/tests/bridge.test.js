import assert from 'node:assert/strict'
import test from 'node:test'
import { boot } from '../../_scripts/回归探针.mjs'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'
import { createPlanStore } from '../src/plans/planStore.js'

async function original(id, change = '') {
  const legacy = await boot()
  assert.deepEqual(legacy.errs, [])
  return JSON.parse(legacy.run(`(() => {
    applyPlan(${JSON.stringify(id)});
    ${change}
    const raw = runSimulation(currentAxis());
    recalc();
    return JSON.stringify({rows: axisState, hits: LAST_RES.hits,
      direct: raw.cum, combat: raw.combat, total: LAST_RES.cum, effect: LAST_RES.effTotal || 0,
      effectDetails: LAST_RES.effDetail, cumulative: LAST_RES.cumSeries});
  })()`))
}

function compare(actual, expected) {
  for (const key of ['total', 'direct', 'effect', 'effectDetails', 'cumulative']) {
    assert.deepEqual(actual[key], expected[key], key)
  }
  assert.ok(expected.hits.length > 0)
  assert.equal(actual.hits.length, expected.hits.length)
  expected.hits.forEach((hit, index) => {
    // Vue 专用焰光读数由 blaze.test.js 单独验收，所有原版字段仍逐一对照。
    const { blaze, buffTrace, effectBuffIds, ...originalFields } = actual.hits[index]
    if (blaze) assert.equal(hit.chr, 'zan')
    assert.deepEqual(originalFields, hit, `命中 ${index + 1}`)
  })
  assert.equal(actual.rows.length, expected.rows.length)
  for (const [index, row] of actual.rows.entries()) {
    const indexes = expected.hits.flatMap((hit, i) => hit.rowIdx === index ? [i] : [])
    assert.deepEqual(row.hitIndexes, indexes, `轴行 ${index + 1} 命中归属`)
    assert.equal(row.direct, indexes.reduce((sum, i) => sum + expected.hits[i].dmg, 0), `轴行 ${index + 1} 直伤`)
  }
}

// ★ default-full-resources（2026-12-10）：赞妮【烈阳余烬】默认满值 60 ⇒ 赞菲光 2,319,469 → 2,483,901
// ★ multiplier-pool-resources（2026-12-10）：今汐【韶光】默认满值 50 ⇒ 今折守 1,091,341 → **1,134,033**
//   （唯一一处：e42@13.8s 的消耗层数 41 → 50，`44.54 × 9 = 400.86%` 倍率增量；赞菲光不受影响）。
// ★ B0（2026-12-11 · W-12）：赞菲光 2,483,901 → **2,496,994**（+13,093）—— 菲比【祈愿 120 / 福音 60】
//   ＋福音生成点从 r1 搬到 z11/e11（原文 skill[2]）；今折守 1,134,033 一位未动（她不在赞菲光里）。
for (const [id, kpi] of [['plan_jin', 1134033], ['plan_zanfei', 2496994]]) {
  test(`${id} 的轴行伤害、命中、结算与总伤逐项等于原版`, async t => {
    const expected = await original(id)
    const input = getPresetInput(id)
    // 源预设采用稀疏行。原界面渲染时会补齐默认字段，数值比较守最终计算口径。
    assert.equal(input.rows.length, expected.rows.length)
    const actual = simulateAxis(JSON.stringify(input))
    compare(actual, expected)
    assert.equal(Math.round(actual.total), kpi)
    t.diagnostic(`${actual.rows.length} 输入行 / ${actual.hits.length} 命中 / ${actual.total}`)
  })
}

test('消费 JSON 轴行与暴击口径，修改只影响当次计算', async () => {
  const input = getPresetInput('plan_zanfei')
  const before = simulateAxis(input)
  const edited = { ...input, critMode: 'crit', rows: input.rows.slice(0, -1) }
  const expected = await original(input.presetId, 'axisState.pop(); CRIT_MODE = "crit";')
  compare(simulateAxis(edited), expected)
  assert.notEqual(expected.total, before.total)
  assert.deepEqual(simulateAxis(input), before)
})

test('队伍配置修改通过原版配装入口逐项重算', async t => {
  const store = createTeamStore()
  store.selectPreset('plan_zanfei')
  const baseline = store.current.value.result
  for (const [field, value] of [['chain', 6], ['weapon', 5], ['weaponName', '白昼之脊'], ['set', 'nybs'], ['first4c', '凝水贵族']]) {
    store.changeLoadout('zan', field, value)
    assert.equal(store.error.value, '', field)
    const expected = await original('plan_zanfei', `ECHO_CONFIG.zan[${JSON.stringify(field)}] = ${JSON.stringify(value)};`)
    compare(store.current.value.result, expected)
    assert.notEqual(store.current.value.result.total, baseline.total, field)
    const changedRows = store.current.value.result.rows.filter((row, index) => row.direct !== baseline.rows[index].direct)
    t.diagnostic(`${field}=${value}：${expected.total}，${changedRows.length} 行直伤变化`)
    store.selectPreset('plan_zanfei')
    assert.deepEqual(store.current.value.result, baseline)
  }
  store.changeCharacter('main', '琳奈')
  assert.equal(store.error.value, '')
  assert.equal(store.current.value.members[0].name, '琳奈')
  const expected = await original('plan_zanfei', `TEAM.main = '琳奈'; ensureChar('琳奈'); axisState = buildDefaultAxisForTeam([TEAM.main, TEAM.sub1, TEAM.sub2]);`)
  compare(store.current.value.result, expected)
})

test('轴编辑保留时间槽，复制独立，并逐行匹配原版重算', async t => {
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_jin'), true, team.error.value)
  const rotation = createRotationStore(team)
  const baseline = team.current.value
  const [first] = rotation.rows.value
  const [earlier, later] = rotation.rows.value.slice(4, 6)
  assert.equal(rotation.edit('up', first.key), false)
  assert.equal(rotation.edit('up', later.key), true)
  assert.equal(rotation.rows.value[4].key, later.key)
  assert.equal(rotation.rows.value[5].key, earlier.key)
  assert.equal(rotation.rows.value[4].t, earlier.t)
  assert.equal(rotation.rows.value[5].t, later.t)
  assert.notEqual(team.current.value.result.total, baseline.result.total)
  const changes = team.current.value.result.rows.filter((row, i) => row.direct !== baseline.result.rows[i].direct)
  t.diagnostic(`调序影响 ${changes.length} 行直伤，总伤 ${baseline.result.total} → ${team.current.value.result.total}`)
  const expected = await original(baseline.input.presetId, `
    const [a,b] = axisState.slice(4,6);
    axisState.splice(4,2,{...b,t:a.t},{...a,t:b.t});
  `)
  compare(team.current.value.result, expected)
  assert.equal(rotation.edit('down', later.key), true)
  assert.deepEqual(team.current.value.result, baseline.result)
  assert.equal(rotation.edit('copy', later.key), true)
  const copied = rotation.rows.value[6]
  assert.notEqual(copied.key, later.key)
  assert.notEqual(team.current.value.input.rows[5], team.current.value.input.rows[6])
  assert.deepEqual(team.current.value.input.rows[5], team.current.value.input.rows[6])
  const duplicated = await original(baseline.input.presetId, 'axisState.splice(6,0,{...axisState[5]});')
  compare(team.current.value.result, duplicated)
  assert.equal(rotation.edit('delete', copied.key), true)
  assert.equal(rotation.edit('delete', copied.key), false)
  assert.deepEqual(team.current.value.result, baseline.result)
})

test('连续快捷追加后，单行拆解读取原版逐击快照', async t => {
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_jin'), true, team.error.value)
  const rotation = createRotationStore(team)
  const baseline = team.current.value
  assert.equal(rotation.appendSkill('jin', 'unknown'), false)
  assert.equal(team.current.value, baseline)
  assert.equal(rotation.appendSkill('jin', 'a1'), true)
  assert.equal(rotation.appendSkill('jin', 'a2'), true)
  const { input, result } = team.current.value
  assert.deepEqual(input.rows.slice(-2).map(({t, chr, skill}) => [t, chr, skill]), [
    [28.3, 'jin', 'a1'], [28.8, 'jin', 'a2'],
  ])
  const expected = await original(input.presetId, `axisState.push(
    {t:28.3,chr:'jin',skill:'a1',mult:null,times:1,res:0},
    {t:28.8,chr:'jin',skill:'a2',mult:null,times:1,res:0});`)
  compare(result, expected)
  const index = input.rows.length - 1
  const inspected = selectRowBreakdown(result, index)
  const hits = expected.hits.filter(hit => hit.rowIdx === index)
  assert.ok(hits.length && hits.some(hit => hit.buffs.length))
  assert.deepEqual(inspected.hits.map(({factors, buffTrace, effectBuffIds, ...hit}) => hit), hits)
  for (const hit of inspected.hits) {
    const factors = Object.fromEntries(hit.factors.map(({key, value}) => [key, value]))
    const numeric = Object.entries(hit.detail).filter(([key, value]) => key !== 'dmgVal' && Number.isFinite(value))
    assert.deepEqual(factors, Object.fromEntries(numeric))
  }
  const markerResult = simulateAxis({ ...input, rows: [{ t: 0, chr: 'jin', skill: '进战' }] })
  assert.deepEqual(selectRowBreakdown(markerResult, 0).hits, [])
  assert.equal(selectRowBreakdown(result, -1), null)
  t.diagnostic(`第 49、50 步直伤 ${result.rows.slice(-2).map(row => row.direct).join(' / ')}，总伤 ${baseline.result.total} → ${result.total}`)
})

test('精确编辑、进战和循环复制与原版一致，方案可恢复', async t => {
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_jin'), true, team.error.value)
  const rotation = createRotationStore(team)
  const disk = new Map()
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) }
  const workspace = createPlanStore(team, () => storage)
  workspace.saveAs('精确排轴')
  const [first, second] = rotation.rows.value
  assert.equal(rotation.updateRow(first.key, 't', -1), false)
  assert.equal(rotation.updateRow(first.key, 't', second.t), true)
  const member = team.current.value.members.find(member => member.key !== first.chr)
  assert.equal(rotation.updateRow(first.key, 'chr', member.key), true)
  const skill = member.skills[1].id
  assert.equal(rotation.updateRow(first.key, 'skill', skill), true)
  assert.equal(rotation.rows.value[0].key, first.key)
  const action = rotation.insertAfter(first.key)
  const marker = rotation.insertAfter(action, true)
  assert.equal(rotation.sortByTime(), true)
  const ordered = rotation.rows.value.map(row => row.key)
  assert.ok(ordered.indexOf(first.key) < ordered.indexOf(second.key))
  assert.equal(rotation.copySegment(1, 2, 3, 0.25), true)
  const expected = await original('plan_jin', `
    Object.assign(axisState[0], {t: axisState[1].t, chr: ${JSON.stringify(member.key)}, skill: ${JSON.stringify(skill)}});
    addRow(0); addRow(1); axisState[2].skill = '进战';
    sortAxisByTime(); loopCopyAxis(1, 2, 3, 0.25);
  `)
  const { input, result } = team.current.value
  assert.deepEqual(input.rows.map(({ t, chr, skill }) => ({ t, chr, skill })),
    expected.rows.map(({ t, chr, skill }) => ({ t, chr, skill })))
  compare(result, expected)
  const enter = rotation.rows.value.find(row => row.key === marker)
  assert.equal(enter.skill, '进战')
  assert.equal(enter.hitCount, 0)
  assert.ok(expected.combat.enters > 1)
  assert.ok(result.combat.at.includes(enter.t))
  assert.deepEqual(result.combat, expected.combat)
  const restored = createTeamStore()
  createPlanStore(restored, () => storage)
  assert.deepEqual(restored.current.value, team.current.value)
  const baseline = simulateAxis(getPresetInput('plan_jin'))
  const changed = result.rows.filter((row, i) => row.direct !== baseline.rows[i]?.direct)
  t.diagnostic(`${result.rows.length} 行，${result.hits.length} 条命中，总伤 ${result.total}，按位置对照 ${changed.length} 行直伤有差异`)
})
