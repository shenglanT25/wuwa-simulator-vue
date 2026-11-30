import assert from 'node:assert/strict'
import test from 'node:test'
import { getZoneCatalog } from '../src/engine/bridge.js'
import { createZoneLabels, zoneLabelOf, zoneTextOf } from '../src/rotation/zoneLabels.js'

test('乘区中文名覆盖词表全部条目，并保留原字段', () => {
  const catalog = getZoneCatalog()
  assert.ok(catalog.all.includes('atk') && catalog.all.includes('effectdeep') && catalog.all.includes('harmMult'),
    '词表应含加算侧、效应与旁路乘区')
  const labels = createZoneLabels(catalog)
  const missing = catalog.all.filter(zone => !labels[zone])
  assert.deepEqual(missing, [], '新增乘区必须补中文名，否则界面会退回原始字段')
  for (const zone of catalog.all) {
    assert.match(zoneTextOf(labels, zone), new RegExp(`（${zone}）`), `${zone} 的中文名后应保留原字段`)
  }
  // 原版已登记的叫法沿用；两处语义含糊的键按原文口径。
  assert.equal(labels.crit, '暴击率')
  assert.equal(labels.harm, '谐度破坏增幅')
  assert.equal(labels.def, '无视防御%')
  assert.equal(labels.res, '抗性穿透')
  assert.equal(labels.er, '共鸣效率')
  assert.equal(zoneLabelOf(labels, 'def'), '无视防御%')
  // 未登记的键退回原字段，不伪造中文名。
  assert.equal(zoneTextOf(labels, 'unknownZone'), 'unknownZone')
  assert.equal(zoneLabelOf(labels, ''), '')
})