import assert from 'node:assert/strict'
import test from 'node:test'
import { effectOwnersByIndex, resolveEffectAttribution } from '../src/analysis/effectAttribution.js'
import { selectAnalysisLedger } from '../src/analysis/analysisLedger.js'
import { selectDamageBySecond, selectEffectSummary } from '../src/analysis/axisDashboard.js'
import { characterDamageByType } from '../src/analysis/characterDamage.js'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'

const owner = (index, fields) => ({ index, owner: '', by: '', src: 'pushEff', ...fields })

test('归因解析区分即时触发、被动追加、单来源DOT与混合DOT', () => {
  assert.equal(resolveEffectAttribution({ name: '霜冻效应' }, owner(0, { by: '甲' })).owner, '甲')
  assert.equal(resolveEffectAttribution({ name: '霜冻效应' }, owner(0, { by: '甲' })).kind, 'trigger')
  const passive = resolveEffectAttribution({ name: '霜冻效应', noticeBy: '乙' }, owner(0, { by: '甲' }))
  assert.equal(passive.owner, '乙')
  assert.equal(passive.by, '甲')
  assert.equal(passive.kind, 'passive')
  const single = resolveEffectAttribution({ name: '光噪效应' }, owner(0, { owner: '甲', by: '乙', src: 'dotStep', owners: ['甲'] }))
  assert.deepEqual([single.owner, single.kind, single.owners], ['甲', 'dot-single', ['甲']])
  const mixed = resolveEffectAttribution({ name: '光噪效应' }, owner(0, { by: '甲', src: 'dotStep', owners: ['甲', '乙'] }))
  assert.equal(mixed.owner, '')
  assert.equal(mixed.kind, 'dot-mixed')
  assert.equal(mixed.label, '混合叠层：甲、乙（不可精确归属）')
  assert.equal(resolveEffectAttribution({ name: '风蚀效应' }, null).owner, '')
  assert.equal(resolveEffectAttribution({ name: '风蚀效应' }, null).label, '归属未记录')
})

test('分析账本按 effectOwners 合并来源，混合DOT不伪造单一角色', () => {
  const members = [{ key: 'a', name: '甲', skills: [{ id: 'a1', name: '一段' }] }, { key: 'b', name: '乙', skills: [{ id: 'a1', name: '一段' }] }]
  const result = {
    rows: [{ t: 1, chr: 'a', skill: 'a1', direct: 0, hitIndexes: [0] }],
    hits: [{ t: 1, chr: 'a', rowIdx: 0, dmg: 0, detail: { types: ['普攻'] } }],
    effectDetails: [
      { t: 1, name: '霜冻效应', dmg: 10 },
      { t: 2, name: '霜冻效应', dmg: 5, noticeBy: '乙' },
      { t: 2, name: '光噪效应', dmg: 20 },
      { t: 3, name: '光蚀效应', dmg: 30 },
    ],
    effectOwners: [
      owner(0, { by: '甲' }),
      owner(1, { by: '甲' }),
      owner(2, { owner: '甲', by: '乙', src: 'dotStep', owners: ['甲'] }),
      owner(3, { by: '甲', src: 'dotStep', owners: ['甲', '乙'] }),
    ],
  }
  const ledger = selectAnalysisLedger({ input: { rows: [] }, result, members })
  const effects = ledger.effects
  assert.deepEqual(effects.map(item => item.attribution.kind), ['trigger', 'passive', 'dot-single', 'dot-mixed'])
  assert.deepEqual(effects.map(item => item.actorName), ['甲', '乙', '甲', '混合叠层：甲、乙（不可精确归属）'])
  assert.equal(effects[0].rowIndex, 0)
  assert.equal(effects[1].triggerName, '甲')
  assert.equal(effects[2].attribution.owner, '甲')
  assert.equal(effects[3].attribution.owner, '')

  const summary = selectEffectSummary(result, { members })
  assert.equal(summary.total, 65)
  assert.equal(summary.unattributedDamage, 30)
  assert.equal(summary.unattributedCount, 1)
  const mixed = summary.items.find(item => item.name === '光蚀效应')
  assert.equal(mixed.details[0].attributionLabel, '混合叠层：甲、乙（不可精确归属）')
  const seconds = selectDamageBySecond(result, { members })
  assert.equal(seconds.find(second => second.second === 3).unattributedEffect, 30)

  assert.deepEqual(characterDamageByType(result.hits, members[0], result.effectDetails, result.effectOwners),
    [{ type: '光噪效应', damage: 20, share: 20 / 30 }, { type: '霜冻效应', damage: 10, share: 10 / 30 }])
})

test('真实 plan_zanfei 的 pushEff 来源已接入分析账本', () => {
  const input = getPresetInput('plan_zanfei'), result = simulateAxis(input)
  assert.ok(result.effectDetails.length > 0 && result.effectOwners.length === result.effectDetails.length)
  const members = [{ key: 'fei', name: '菲比' }, { key: 'zan', name: '赞妮' }, { key: '漂泊者-衍射', name: '漂泊者-衍射' }]
  const ledger = selectAnalysisLedger({ input, result, members })
  assert.ok(ledger.effects.every(item => item.attribution.owner && item.actorName !== '归属未记录'))
  const summary = selectEffectSummary(result, { members })
  assert.equal(summary.unattributedCount, 0)
  assert.ok(summary.items[0].details.every(item => item.owner))
  assert.equal(effectOwnersByIndex(result.effectOwners).size, result.effectOwners.length)
})
