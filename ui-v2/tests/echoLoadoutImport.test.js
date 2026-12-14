import test from 'node:test'
import assert from 'node:assert/strict'
import { createTeamStore } from '../src/team/teamStore.js'

test('完整配装导入同时写入套装、武器、首位、共鸣链与五槽主副词条', () => {
  const team = createTeamStore()
  team.changeCharacter('main', 'qing')
  assert.equal(team.error.value, '')
  assert.equal(team.current.value.members.find(item => item.slot === 'main')?.key, 'qing')
  const config = {
    set: 'qingxie', weaponName: '云琅', weapon: 1, first4c: '天傀劫煞', chain: 2,
    subTier: 7, fixedAtk: true, echo4c: true,
    slots: [
      { star: 4, main: '暴击伤害', subs: [{ k: '共鸣效率', t: 6 }, { k: '暴击率', t: 7 }] },
      { star: 3, main: '气动增伤', subs: [{ k: '共鸣技能增伤', t: 6 }] },
      { star: 3, main: '气动增伤', subs: [] },
      { star: 1, main: '攻击%', subs: [] },
      { star: 1, main: '攻击%', subs: [] },
    ],
  }
  assert.equal(team.applyFullEchoLoadout('qing', config), true, team.error.value)
  const member = team.current.value.members.find(item => item.key === 'qing')
  assert.equal(member.set, 'qingxie')
  assert.equal(member.weaponName, '云琅')
  assert.equal(member.chain, 2)
  assert.equal(member.first4c, '天傀劫煞')
  assert.equal(member.echo.slots[0].main, '暴击伤害')
  assert.deepEqual(member.echo.slots[0].subs, [{ k: '共鸣效率', t: 6 }, { k: '暴击率', t: 7 }])
})
