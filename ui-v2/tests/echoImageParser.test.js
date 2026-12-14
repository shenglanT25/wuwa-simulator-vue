import test from 'node:test'
import assert from 'node:assert/strict'
import { parseEchoImageOcr } from '../src/team/echoImageParser.js'

const catalog = { characters: [
  { key: 'qing', name: '清宵' }, { key: 'da', name: '达妮娅' }, { key: '维里奈', name: '维里奈' },
] }

const qingText = `清宵 Lv.90 2
共鸣者属性
攻击 2259
武器
云路 Lv.90 谐振1阶
声骸 COST 12/12
天傀劫煞 COST4 4
暴击伤害 44.0%
攻击 150
共鸣效率 8.4%
攻击 50
暴击 6.9%
暴击伤害 15.0%
共鸣解放伤害加成 9.4%
封庭围圃 COST3 3
气动伤害加成 30.0%
攻击 100
共鸣技能加成 7.9%
暴击伤害 12.6%
攻击 7.1%
重击加成 7.9%
啸聚尊兽 COST3 3
气动伤害加成 30.0%
攻击 100
暴击 7.5%
共鸣效率 7.6%
攻击 40
心傀·祈 COST1 1
攻击 18.0%
生命 2280
暴击 9.3%
共鸣解放伤害加成 10.1%
暴击伤害 17.4%
共鸣效率 6.8%
金庭候 COST1 1
攻击 18.0%
生命 2280
攻击 10.1%
暴击 8.1%
生命 320
共鸣效率 9.2%
技能
共鸣链`

const daText = `达妮娅 Lv.90 0
武器
质作的矮星 Lv.90 谐振1阶
声骸 COST 12/12
无归的谬误 COST4 4
暴击伤害 44.0%
攻击 150
共鸣效率 9.2%
生命 360
攻击 40
防御 12.8%
迷胧幻蛾 COST3 3
热熔伤害加成 30.0%
攻击 100
共鸣解放加成 8.6%
普攻加成 8.6%
暴击伤害 12.6%
生命 430
重工铁蹄 COST3 3
热熔伤害加成 30.0%
攻击 100
暴击 9.3%
暴击伤害 12.6%
生命 390
防御 9.0%
冰盈舞者 COST1 1
攻击 18.0%
生命 2280
生命 7.9%
共鸣效率 10.0%
共鸣解放加成 8.6%
暴击伤害 13.8%
矿岩熊蜂 COST1 1
攻击 18.0%
生命 2280
暴击伤害 12.6%
暴击 7.5%
攻击 9.4%
普攻加成 9.4%
共鸣解放加成 8.6%
技能
共鸣链`

test('解析清宵库街区图片：套装、主词条、第二主条与副词条档位', () => {
  const [loadout] = parseEchoImageOcr({ text: qingText }, catalog)
  assert.equal(loadout.character, '清宵')
  assert.equal(loadout.chain, 2)
  assert.equal(loadout.weaponName, '云路')
  assert.equal(loadout.set, 'qingxie')
  assert.equal(loadout.first4c, '天傀劫煞')
  assert.equal(loadout.slots.length, 5)
  assert.deepEqual(loadout.slots[0], {
    star: 4, main: '暴击伤害', echoName: '天傀劫煞', mainValue: 44,
    subs: [
      { k: '共鸣效率', t: 6, value: 8.4, confidence: 'high' },
      { k: '攻击固定', t: 2, value: 50, confidence: 'high' },
      { k: '暴击率', t: 7, value: 6.9, confidence: 'high' },
      { k: '暴击伤害', t: 6, value: 15, confidence: 'high' },
      { k: '共鸣解放增伤', t: 4, value: 9.4, confidence: 'high' },
    ],
  })
  assert.equal(loadout.slots[1].main, '气动增伤')
  assert.equal(loadout.slots[1].subs.length, 4)
  assert.ok(!loadout.slots[1].subs.some(sub => sub.k === '攻击固定' && sub.value === 100))
})

test('达妮娅 4C 优先确定隐世回光，不被 3C 重名套装带偏', () => {
  const [loadout] = parseEchoImageOcr({ text: daText }, catalog)
  assert.equal(loadout.character, '达妮娅')
  assert.equal(loadout.set, 'yinshi')
  assert.equal(loadout.first4c, '无归的谬误')
  assert.equal(loadout.slots.length, 5)
  assert.equal(loadout.slots[0].main, '暴击伤害')
  assert.equal(loadout.slots[1].main, '热熔增伤')
})

test('无声骸卡时返回明确警告，不伪造配装', () => {
  const [loadout] = parseEchoImageOcr({ text: '清宵 Lv.90 2\n武器\n云路 Lv.90 谐振1阶' }, catalog)
  assert.equal(loadout.slots.length, 0)
  assert.ok(loadout.warnings.some(message => message.includes('0 个声骸槽')))
  assert.ok(loadout.warnings.some(message => message.includes('无法根据声骸名确定套装')))
})
