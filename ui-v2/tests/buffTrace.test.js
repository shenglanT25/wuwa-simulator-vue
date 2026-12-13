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
