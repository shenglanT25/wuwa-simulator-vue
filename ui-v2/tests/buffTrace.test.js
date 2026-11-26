import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, simulateAxis, getRowSettings } from '../src/engine/bridge.js'

test('赞妮第13步无视防御影响直伤，光噪加深影响独立结算', () => {
  const input = getPresetInput('plan_zanfei')
  const run = id => simulateAxis({ ...input, rows: input.rows.map((row,i) => i === 12 && id ? {...row,buffStates:{[id]:'off'}} : row) })
  const baseline = run()
  const hit = baseline.hits[12]
  assert.equal(hit.sid,'a3')
  assert.equal(hit.buffTrace.find(b=>b.id==='wp:zan:0').status,'skill')
  assert.equal(hit.buffTrace.find(b=>b.id==='wp:zan:1').status,'character')
  assert.ok(hit.effectBuffIds.includes('wp:zan:1'))
  const effect = r => r.spectroApplications.find(x=>x.rowIndex===12).conversion.damage
  assert.equal(run('wp:zan:1').hits[12].dmg,hit.dmg)
  assert.ok(Math.abs(effect(baseline)/effect(run('wp:zan:1'))-1.5)<1e-12)
  assert.ok(run('wp:zan:0').hits[12].dmg<hit.dmg)
  assert.equal(effect(run('wp:zan:0')),effect(baseline))
  const settings = Object.values(getRowSettings(input,12,baseline).buffs).flat()
  assert.equal(settings.find(b=>b.id==='wp:zan:1').effect,true)
})
