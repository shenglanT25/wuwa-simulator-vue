import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { PRECONDITION_GROUPS, conditionEntries, preconditionGroupOf, removeConditionValue, setConditionValue } from '../src/rotation/preconditionCatalog.js'
import { componentServer } from './helpers/componentHost.js'

test('前置条件分类覆盖角色、目标与主动触发，废弃术语默认隐藏', () => {
  assert.deepEqual(PRECONDITION_GROUPS.map(group => group.id), ['self', 'target', 'action'])
  assert.equal(preconditionGroupOf('自身生命'), 'self')
  assert.equal(preconditionGroupOf('目标生命'), 'target')
  assert.equal(preconditionGroupOf('缚罪标记'), 'target')
  assert.equal(preconditionGroupOf('天籁'), 'action')
  const settings = {
    conditionKeys: ['自身生命', '目标生命', '烟岚攻击提升'],
    conditionTerms: { 自身生命: { unit: '%' }, 目标生命: { unit: '%' }, 烟岚攻击提升: { unit: '层', _deprecated: true } },
  }
  const entries = conditionEntries(settings, { cond: { 自身生命: 65, 烟岚攻击提升: 1 } }, {})
  assert.equal(entries.find(entry => entry.key === '自身生命').value, '65')
  assert.equal(entries.find(entry => entry.key === '烟岚攻击提升').deprecated, true)
  assert.equal(setConditionValue('自身生命=65', '目标生命', 70), '自身生命=65 目标生命=70')
  assert.equal(removeConditionValue('自身生命=65 目标生命=70', '自身生命'), '目标生命=70')
})

test('前置条件面板按分类显示数值、满足开关、事件动作与旧值兼容', async t => {
  const server = await componentServer(t)
  const { default: PreconditionPanel } = await server.ssrLoadModule('/src/rotation/PreconditionPanel.vue.test-client.js')
  const row = { skill: 'r11', cond: { 雪锈: 3, 烟岚攻击提升: 1 }, flag: true }
  const settings = {
    preUsable: false, fields: [], deadFields: [{ key: 'pre', label: '前置', value: 9 }],
    conditionKeys: ['雪锈', '目标生命', '烟岚攻击提升'],
    conditionTerms: { 雪锈: { unit: '层', hint: '雪锈层数' }, 目标生命: { unit: '%', hint: '目标生命百分比' }, 烟岚攻击提升: { unit: '层', _deprecated: true } },
    buffs: { teamSkill: [{ id: 'b', name: '测试条件 Buff', needFlag: true, condText: '目标生命低于 70%' }] },
  }
  const html = await renderToString(createSSRApp(PreconditionPanel, { row, settings, draft: {} }))
  assert.match(html, /角色状态与资源（释放前）/)
  assert.match(html, /目标状态（释放前）/)
  assert.match(html, /主动触发与条件门/)
  assert.match(html, /释放前动作/)
  assert.match(html, /aria-label="雪锈"/)
  assert.match(html, /aria-label="目标生命"/)
  assert.match(html, /满足前置／条件/)
  assert.match(html, /测试条件 Buff/)
  assert.match(html, /烟岚攻击提升 = 1 层（已废弃）/)
  assert.match(html, /前置 = 9（本技能不读取，不改变任何数值）/)
  assert.doesNotMatch(html, /aria-label="烟岚攻击提升"/)
  assert.match(html, /feature-help-toggle/)
  assert.match(html, /aria-expanded="false"/)
  assert.doesNotMatch(html, /data-cond-note/, '功能说明默认折叠')
})

test('行前插入事件复用事件模型，默认提前 0.5 秒且 0 秒不产生负时间', () => {
  const team = createTeamStore()
  assert.ok(team.selectPreset('plan_zanfei'), team.error.value)
  const rotation = createRotationStore(team)
  const keys = rotation.rows.value.map(row => row.key)
  const targetIndex = 5
  const target = team.current.value.input.rows[targetIndex]
  const added = rotation.insertEventBefore(keys[targetIndex], { t: target.t - 0.5, chr: target.chr, event: 'fieldEnter' })
  assert.ok(added)
  const rows = team.current.value.input.rows
  assert.equal(rows.length, team.current.value.result.rows.length)
  assert.equal(rows[targetIndex].event, 'fieldEnter')
  assert.equal(rows[targetIndex].t, Math.max(0, target.t - 0.5))
  assert.equal(rows[targetIndex + 1].skill, target.skill)
  const first = rotation.rows.value[0]
  const zeroAdded = rotation.insertEventBefore(first.key, { t: 0, chr: first.chr, event: 'fieldEnter' })
  assert.ok(zeroAdded)
  assert.equal(team.current.value.input.rows[0].t, 0)
  assert.equal(team.current.value.input.rows[0].event, 'fieldEnter')
})
