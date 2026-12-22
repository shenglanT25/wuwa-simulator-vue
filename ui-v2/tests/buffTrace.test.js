import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, simulateAxis, getRowSettings } from '../src/engine/bridge.js'

test('逐击贡献回读实例/乘区/数值，过期双条件窗给出排除原因', () => {
  const input = { version:1, team:{main:'绯雪',sub1:'洛瑟菈',sub2:'穗穗'}, rows:[
    {t:1,chr:'穗穗',skill:'e11',mult:null,times:1,res:0},
    {t:2,chr:'穗穗',skill:'延1',mult:null,times:1,res:0},
    {t:3,chr:'洛瑟菈',skill:'变01',mult:null,times:1,res:0},
    {t:4,chr:'绯雪',skill:'a01',mult:null,times:1,res:0},
    {t:10,chr:'绯雪',skill:'a01',mult:null,times:1,res:0},
  ], loadout:Object.fromEntries(['绯雪','洛瑟菈','穗穗'].map(chr=>[chr,{set:'none',slots:[],weaponName:chr==='穗穗'?'栖霞饮露':'',weapon:1,fixedAtk:true,chain:0}])) }
  const result = simulateAxis(input)
  const instance = result.buffWindowHistory.find(w=>w.id==='wp:穗穗:0')
  const covered = result.hits.find(h=>h.rowIdx===3).buffTrace.find(b=>b.id==='wp:穗穗:0')
  assert.equal(covered.status,'skill')
  assert.equal(covered.instanceId,instance.instanceId)
  assert.deepEqual(covered.contribution,{instanceId:instance.instanceId,zone:'atk',value:0.2})
  assert.equal(covered.matched,true)
  assert.equal(covered.exclusionReason,'')
  const expired = result.hits.find(h=>h.rowIdx===4).buffTrace.find(b=>b.id==='wp:穗穗:0')
  assert.equal(expired.status,'red')
  assert.equal(expired.matched,false)
  assert.equal(expired.exclusionReason,'窗口已到期')
  assert.equal(expired.contribution,null)
})

test('生产累积点贡献：防御倍率、技能加深、类型易伤、技能增伤提升与通配效应', () => {
  const row = (t, skill) => ({ t, chr: '', skill, mult: null, times: 1, res: 0 })
  const run = (main, chain, rows, subs = []) => simulateAxis({
    version: 1, team: { main, sub1: subs[0] ?? null, sub2: subs[1] ?? null },
    loadout: Object.fromEntries([main, ...subs].map(chr => [chr, { set: 'none', slots: [], weaponName: '', weapon: 1, fixedAtk: true, chain }])),
    rows: rows.map(r => ({ ...r, chr: r.chr || main })),
  })
  const trace = (result, hitIndex, id) => result.hits[hitIndex].buffTrace.find(b => b.id === id)
  const defRun = run('渊武', 3, [row(1, 'e11')])
  assert.equal(trace(defRun, 0, 'wy_c3_def')?.contribution?.zone, 'defMult')
  // zhe_yy_skdeep 是「下一位登场角色」延奏加深：需要副C接场，单角色轴不会触发（不是产品缺陷）
  const deepRun = run('折枝', 0, [row(1, '延1'), { ...row(2, 'e01'), chr: '守岸人' }], ['守岸人'])
  assert.equal(trace(deepRun, 1, 'zhe_yy_skdeep')?.contribution?.zone, 'skilldeep')
  const vulnRun = run('爱弥斯', 6, [row(1, 'e11')])
  assert.equal(trace(vulnRun, 0, 'ams_c6_vuln')?.contribution?.zone, 'vuln')
  const boostRun = run('丽贝卡', 6, [{ ...row(1, '变1'), chr: '椿' }, row(2, 'a01')], ['椿'])
  assert.equal(trace(boostRun, 1, 'lbk_c6_skl')?.contribution?.zone, 'skillBoostMult')
  const wildcardRun = run('千咲', 6, [row(1, 'e11'), { ...row(2, 'e11'), chr: '赞妮' }], ['赞妮'])
  const wildcard = trace(wildcardRun, 1, 'ch__6_effectdeep_8')
  assert.equal(wildcard?.status, 'skill')
  assert.equal(wildcard?.contribution?.zone, 'effectdeep')
  assert.equal(wildcard?.contribution?.value, 0.3)
})

test('资格通过但本击未使用保持 matched，普通直伤不吃通配效应且固定值平数显示', async () => {
  const { buffContributionText } = await import('../src/rotation/buffEvidenceText.js')
  assert.equal(buffContributionText({ zone: 'fixDmg', value: 61803 }), '固定伤害 +61803.00')
  assert.equal(buffContributionText({ zone: 'fixAtk', value: 250 }), '固定攻击 +250.00')
  const input = { version: 1, team: { main: '千咲', sub1: '赞妮', sub2: null }, rows: [
    { t: 1, chr: '千咲', skill: 'e11', mult: null, times: 1, res: 0 },
    { t: 2, chr: '赞妮', skill: 'a01', mult: null, times: 1, res: 0 },
  ], loadout: Object.fromEntries(['千咲', '赞妮'].map(chr => [chr, { set: 'none', slots: [], weaponName: '', weapon: 1, fixedAtk: true, chain: 6 }])) }
  const result = simulateAxis(input)
  const trace = result.hits.find(h => h.rowIdx === 1).buffTrace.find(b => b.id === 'ch__6_effectdeep_8')
  assert.equal(trace.status, 'character')
  assert.equal(trace.matched, true)
  assert.equal(trace.contribution, null)
  assert.equal(trace.exclusionReason, '本次命中不是效应伤害')
})
test('赞妮第13步无视防御影响直伤，第18步光噪加深影响独立结算', () => {
  const input = getPresetInput('plan_zanfei')
  const run = (id, index = 12) => simulateAxis({ ...input, rows: input.rows.map((row,i) => i === index && id ? {...row,buffStates:{[id]:'off'}} : row) })
  const baseline = run()
  const hit = baseline.hits[12]
  assert.equal(hit.sid,'a3')
  assert.equal(hit.buffTrace.find(b=>b.id==='wp:zan:0').status,'skill')
  assert.equal(hit.buffTrace.find(b=>b.id==='wp:zan:1').status,'character')
  const effectHit = baseline.hits.find(hit => hit.rowIdx === 17)
  assert.equal(effectHit.sid, 'e11')
  assert.ok(effectHit.effectBuffIds.includes('wp:zan:1'))
  const effect = r => r.spectroApplications.find(x=>x.rowIndex===17).conversion.damage
  assert.equal(run('wp:zan:1', 17).hits[12].dmg,hit.dmg)
  assert.ok(Math.abs(effect(baseline)/effect(run('wp:zan:1', 17))-1.5)<1e-12)
  assert.ok(run('wp:zan:0').hits[12].dmg<hit.dmg)
  assert.equal(effect(run('wp:zan:0')),effect(baseline))
  const settings = Object.values(getRowSettings(input,17,baseline).buffs).flat()
  assert.equal(settings.find(b=>b.id==='wp:zan:1').effect,true)
})
