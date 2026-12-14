import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, getTeamView } from '../src/engine/bridge.js'
import { skillOptionLabel } from '../src/rotation/skillOptions.js'

// ★ C704（集成侧补强）：来源批只改了展示层、没补 ui-v2 断言 —— 这两条锁住「响应派生」在人眼处的两件事。
//   ⚠ 防双算的牙不在 UI：引擎 `Engine.Damage.hit` + `runSimulation` 的 `detail.respDerived` 才是判据
//     （`_scripts\test-engine.mjs` 的 C704/C794 负责）；这里只守「用户能不能看见原因」。
test('响应派生技能：选项标签带「· 响应派生·不计直伤」后缀，普通技能不带', () => {
  const skill = { id: 'c01', name: '骇破响应·数据崩解伤害', group: '黑墙深度', branch: '共鸣回路' }
  assert.equal(skillOptionLabel(skill), '黑墙深度 · 骇破响应·数据崩解伤害（c01）')
  assert.equal(skillOptionLabel({ ...skill, respOnly: true }), '黑墙深度 · 骇破响应·数据崩解伤害（c01） · 响应派生·不计直伤')
  assert.equal(skillOptionLabel({ ...skill, respOnly: false }), '黑墙深度 · 骇破响应·数据崩解伤害（c01）')
})

test('respOnly 只由 harmResp.respSkill 命中产生：预设队全员不标（不过度标记）', () => {
  // plan_zanfei 的 赞妮／菲比／漂泊者-衍射 都没有 harmResp ⇒ 每一条技能都必须 respOnly=false。
  const view = getTeamView(getPresetInput('plan_zanfei'))
  const marked = view.flatMap(member => (member.skills || []).filter(skill => skill.respOnly).map(skill => `${member.key}|${skill.id}`))
  assert.deepEqual(marked, [])
  // 字段本身必须显式存在（布尔），否则「没标」与「没算」分不清。
  for (const member of view) for (const skill of member.skills || []) assert.equal(skill.respOnly, false)
})