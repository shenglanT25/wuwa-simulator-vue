import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { EVENT_TYPES, eventLabel, eventSummary, normalizeEventRow } from '../src/rotation/axisEvent.js'

// ★ parallel/down（C682）：第七类轴行事件 `down`（失去意识）。
//   这一支**只依赖 `axisEvent.js` 与生产 html 的源码锚**（不 import vue / vite），
//   所以在没有 `node_modules` 的克隆里也能真跑 —— 证明「编辑器能选它、写回后字段齐全、引擎真认这个类型名」。
//   ★ evclose 集成：与 parallel/switchtarget（C681）合并后类型表由六类变**七类**（`switchTarget` 插在 `down` 之前）
//     ⇒ 下面两处「逐字全等」的名单跟着扩到七类（仍是全等：多一个/少一个/拼错都红，不是放宽）。
test('失去意识（down）是事件类型之一，行字段与其它事件同一份契约', () => {
  assert.equal(EVENT_TYPES.down, '失去意识')
  assert.deepEqual(Object.keys(EVENT_TYPES), ['damaged', 'revive', 'fieldEnter', 'modeSwitch', 'lockOn', 'switchTarget', 'down'])
  const bare = normalizeEventRow({ t: 6.5, chr: '清宵', event: 'down' })
  assert.deepEqual(bare, { t: 6.5, chr: '清宵', event: 'down' })
  assert.equal(eventLabel(bare), '失去意识')
  assert.equal(eventSummary(bare), '')
  const full = normalizeEventRow({ t: 2, chr: '清宵', event: 'down', target: '怪', note: '倒地', hpAfter: 0 })
  assert.deepEqual(full, { t: 2, chr: '清宵', event: 'down', target: '怪', note: '倒地', hpAfter: 0 })
  assert.equal(eventSummary(full), '目标 怪 · 受击后血量 0 · 倒地')
  // 判据不放宽：拼错 / 带 skill / 时间为负 一律拒收（与其它五类同一套校验）
  assert.throws(() => normalizeEventRow({ t: 1, chr: '清宵', event: 'downn' }), /未知事件类型/)
  assert.throws(() => normalizeEventRow({ t: 1, chr: '清宵', event: 'down', skill: 'a01' }), /不能包含技能/)
  assert.throws(() => normalizeEventRow({ t: -1, chr: '清宵', event: 'down' }), /非负有限数字/)
})

test('生产件源码锚：引擎 EVENT_KINDS / 原版 UI 事件表都认 down', () => {
  const html = readFileSync(fileURLToPath(new URL('../../鸣潮伤害模拟器.html', import.meta.url)), 'utf8')
  const kinds = /const EVENT_KINDS = \{([^}]*)\}/.exec(html)
  assert.ok(kinds, '引擎里必须有 EVENT_KINDS 类型表')
  // ★ parallel/event-dodge-success（C830）：引擎类型表由七类变**八类** —— 多出来的 `dodgeSuccess`（成功闪避）
  //   是**引擎自动 emit 的派生前置事件**（闪避反击技能带 `dodgeCounter`/castTypes「闪避反击」⇒ 首个 hit 前自动 emit），
  //   **不是轴行事件**：UI 的行类型表（`axisEvent.js` 的 EVENT_TYPES）仍是七类，手写 `event:"dodgeSuccess"`
  //   的行会被 normalizeEventRow 拒收、schema-check 也判红（轴行写它 = 写了没人派发）。
  assert.deepEqual((kinds[1].match(/[A-Za-z]+/g) || []), ['damaged', 'revive', 'fieldEnter', 'modeSwitch', 'lockOn', 'switchTarget', 'down', 'dodgeSuccess'])
  assert.match(html, /down: \{ label: "失去意识"/, '原版 UI 的事件行模板必须能渲染「失去意识」')
  // 派生前置事件不能出现在行类型表里（两种界面同一口径：不可手写）
  assert.deepEqual(Object.keys(EVENT_TYPES), ['damaged', 'revive', 'fieldEnter', 'modeSwitch', 'lockOn', 'switchTarget', 'down'])
  assert.equal(Object.prototype.hasOwnProperty.call(EVENT_TYPES, 'dodgeSuccess'), false)
  assert.throws(() => normalizeEventRow({ t: 1, chr: '穗穗', event: 'dodgeSuccess' }), /未知事件类型/)
})