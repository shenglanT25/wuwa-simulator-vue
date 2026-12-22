import assert from 'node:assert/strict'
import test from 'node:test'
import { getCatalog, getPresetInput, getTeamView } from '../src/engine/bridge.js'
import { filterAxisFields } from '../src/calculation/axisInputFields.js'

const catalog = getCatalog()
const fields = catalog.axisInputs.filter(field => !['harmCost', 'targetTier'].includes(field.key))

test('轴级输入只保留当前轴角色的角色专属字段与通用字段', () => {
  const input = getPresetInput('plan_jin')
  const members = getTeamView(input)
  const visible = filterAxisFields(fields, input, members, catalog.characters)
  const keys = new Set(visible.map(field => field.key))
  for (const key of ['shTshHit', 'zzLyGain', 'segMode', 'weaponLy', 'harmEff', 'resEnergy', 'hpInit', 'hpCap']) assert.ok(keys.has(key), key)
  for (const key of ['ssXwFfx', 'fxJoinAt', 'qingDown', 'xkMain', 'znKdHit']) assert.equal(keys.has(key), false, key)

  const zanfei = getPresetInput('plan_zanfei')
  const zanMembers = getTeamView(zanfei)
  const zanKeys = new Set(filterAxisFields(fields, zanfei, zanMembers, catalog.characters).map(field => field.key))
  assert.ok(zanKeys.has('znKdHit'))
  assert.ok(zanKeys.has('wdCwHit'))
  assert.equal(zanKeys.has('wdDyHit'), false, '漂泊者-衍射不显示导电字段')
  assert.equal(zanKeys.has('ssFfxHit'), false)
})

test('角色别名与夏空交响诗字段可归到对应角色', () => {
  const member = [{ key: '漂泊者-导电', name: '漂泊者-导电' }, { key: '夏空', name: '夏空' }]
  const input = { rows: [{ chr: '漂泊者-导电' }, { chr: '夏空' }] }
  const keys = new Set(filterAxisFields(fields, input, member, catalog.characters).map(field => field.key))
  assert.ok(keys.has('wdDyHit'))
  assert.ok(keys.has('xkMain'))
  assert.equal(keys.has('wdCwHit'), false)
  const none = filterAxisFields(fields, { rows: [] }, member, catalog.characters)
  assert.ok(none.every(field => ['segMode', 'weaponLy', 'harmEff', 'resEnergy', 'hpInit', 'hpCap'].includes(field.key)))
})
