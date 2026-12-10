import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, getRowSettings, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { groupSkillOptions, skillOptionLabel } from '../src/rotation/skillOptions.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'
import { selectAnalysisEvents, selectBuffWindows } from '../src/analysis/axisAnalysis.js'

const preset = getPresetInput('plan_zanfei')
const rover = '漂泊者-衍射'
const resonance = 'lum_c6_res'
const candidates = (input, row, result) => Object.values(getRowSettings(input, row, result).buffs).flat()

test('技能下拉沿用技能库分支、子分支和原始 ID', () => {
  const phoebe = getTeamView(preset).find(member => member.key === 'fei')
  const groups = groupSkillOptions(phoebe.skills)
  const e11 = groups.get('共鸣回路').find(skill => skill.id === 'e11')
  assert.equal(skillOptionLabel(e11), '交错星辉的祝祷 · 显明告解伤害（e11）')
  assert.equal([...groups.values()].flat().length, phoebe.skills.length)
})

test('Buff 候选筛去外队同套装及未解锁链，并保留当前队伍未触发项', () => {
  const result = simulateAxis(preset)
  const find = id => candidates(preset, 1, result).find(buff => buff.id === id)
  for (const id of ['lok_set_atk', 'qingyun_atk_丹瑾', 'lx_c4_elem', 'lbk_c2_deep', resonance, 'fei_c4_res']) {
    assert.equal(find(id), undefined, id)
  }
  assert.equal(find('fei_echo_elem').live, true)
  assert.equal(find('fei_set_atk').live, false)
  assert.equal(find('qingyun_p2').zone, 'er')
  const swapped = { ...preset, loadout: { fei: { set: 'yongzhu' }, [rover]: { set: 'qingyun' } } }
  const switched = candidates(swapped, 1, simulateAxis(swapped))
  assert.ok(switched.every(buff => buff.id !== 'fei_set_atk' && buff.id !== 'qingyun_p2'))
})

test('光主六链的触发、抗性系数、逐击和整轴窗口一致', () => {
  assert.equal(getTeamView(preset).find(member => member.key === rover).chain, 0)
  for (const [chain, skip, expected] of [[0, false, false], [5, false, false], [6, false, true], [6, true, false]]) {
    const input = { ...preset, loadout: { [rover]: { chain } }, rows: preset.rows.map(row =>
      skip && row.chr === rover && ['e01', 'e11', 'e12'].includes(row.skill) ? { ...row, skipBuffs: true } : row) }
    const result = simulateAxis(input)
    const row = selectRowBreakdown(result, 17)
    assert.deepEqual([row.chr, row.skill], [rover, 'e11'])
    const [hit] = row.hits
    assert.equal(hit.detail.resF, expected ? 1 : 0.9)
    assert.equal(hit.buffIds.includes(resonance), expected)
    assert.equal(selectAnalysisEvents(result, new Map()).some(event => event.buffIds.includes(resonance)), expected)
    const window = selectBuffWindows(result).find(buff => buff.id === resonance)
    assert.deepEqual(window && [window.start, window.end], expected ? [4.44, 43.19] : undefined)
    assert.equal(candidates(input, 17, result).find(buff => buff.id === resonance)?.live, chain === 6 ? expected : undefined)
  }
  const input = { ...preset, loadout: { [rover]: { chain: 6 } } }
  const off = { ...input, rows: input.rows.map((row, i) => i === 17 ? { ...row, buffStates: { [resonance]: 'off' } } : row) }
  const readHit = axis => selectRowBreakdown(simulateAxis(axis), 17).hits[0]
  const live = readHit(input)
  const blocked = readHit(off)
  assert.equal(blocked.detail.resF, 0.9)
  assert.ok(Math.abs(blocked.dmg / live.dmg - 0.9) < 1e-12)
  assert.equal(blocked.buffIds.includes(resonance), false)
})

test('菲比第 2 步转化和赞妮余烬快照各读所属结算点', () => {
  const result = simulateAxis(preset)
  const first = selectRowBreakdown(result, 0)
  const second = selectRowBreakdown(result, 1)
  assert.equal(first.t, second.t)
  assert.equal(first.spectroApplications.length, 0)
  // ★ resource-anomaly-consumption（2026-12-11）：余烬 `init` 由满值 60 改回 0（实际消耗语义）⇒
  //   第 1 步快照读的是「本轴真的生成的量」= 0（原来满值 60，+1 被上限吃掉），
  //   第 2 步光噪转化给 1 层（60→1 的差别来自起手值，不是转化规则本身）。
  assert.ok(first.hits.every(hit => hit.zf?.embers === 0))
  const [application] = second.spectroApplications
  assert.deepEqual([application.before, application.conversion.afterClear], [0, 0])
  assert.equal(application.conversion.zani.ember, 1)
  assert.equal(second.hits[0].zf.embers, 1)
  const outro = preset.rows.findIndex(row => row.chr === 'zan' && row.skill === '延1')
  const last = selectRowBreakdown(result, outro)
  assert.equal(last.hits[0].zf.embers, 0)
})
