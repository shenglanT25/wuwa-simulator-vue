import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, simulateAxis, getRowSettings } from '../src/engine/bridge.js'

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
