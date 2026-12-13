import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'
import { buffWindowTraceSource } from '../build/buffWindowTraceSource.js'

// 真实引擎：两条预设覆盖「同一 id 反复刷新」与「同 id 换定义覆盖 / 删除闭合」两种形状。
const zanfei = getPresetInput('plan_zanfei')
const jin = getPresetInput('plan_jin')
const zanfeiRun = simulateAxis(zanfei)
const jinRun = simulateAxis(jin)
const windowsOf = (result, id) => result.buffWindowHistory.filter(window => window.id === id)

test('刷新：同一条 buff 每次重触发各留一条窗口，旧窗口在覆盖点闭合', () => {
  const history = zanfeiRun.buffWindowHistory
  const windows = windowsOf(zanfeiRun, 'zan_set5_crit')
  assert.ok(windows.length >= 2, `同 id 应留多条窗口，实际 ${windows.length}`)
  for (let i = 1; i < windows.length; i++) {
    const [prev, next] = [windows[i - 1], windows[i]]
    assert.equal(prev.closeReason, 'refresh')
    assert.equal(prev.closeKnown, true)
    assert.ok(prev.closedAt <= prev.end + 1e-9, `旧窗口应在自身声明末端之前闭合：${prev.closedAt} / ${prev.end}`)
    assert.ok(prev.closedAt <= next.start + 1e-9, `旧窗口不得晚于新窗口起点：${prev.closedAt} / ${next.start}`)
    assert.ok(next.sequence > prev.sequence)
  }
  // 终态快照只有一份 —— 历史必须比快照多，否则等于又退回了 result.buffs。
  assert.equal(zanfeiRun.buffs.filter(buff => buff.id === 'zan_set5_crit').length, 1)
  assert.ok(history.length > zanfeiRun.buffs.length)
})

test('多次触发：两条不重叠的窗口，前一条在自身声明末端自然到期', () => {
  const windows = windowsOf(zanfeiRun, 'lum_pass_jingling')
  assert.equal(windows.length, 2)
  const [first, second] = windows
  assert.equal(first.closeReason, 'expire')
  assert.equal(first.closedAt, first.end)
  assert.ok(second.start >= first.end - 1e-9)
  assert.equal(second.closedAt, null)
})

test('覆盖：同一 id 换成另一条定义时各自成窗，名称不被合并', () => {
  const windows = windowsOf(jinRun, 'wp_dyn_on_zhe')
  const names = new Set(windows.map(window => window.name))
  assert.ok(names.size >= 3, `层层叠加应留下不同定义，实际 ${[...names].join(' / ')}`)
  for (const window of windows) assert.ok(window.name.includes('层'))
  const count = id => jinRun.buffWindowHistory.filter(window => window.id === id).length
  assert.ok(count('wp_dyn_on_zhe') > 1)
})

test('删除：能取到事件时刻时按时刻闭合并标记 closeKnown', () => {
  const deleted = jinRun.buffWindowHistory.filter(window => window.closeReason === 'delete')
  assert.ok(deleted.length >= 1, '该轴应有一条被删除的窗口')
  for (const window of deleted) {
    assert.equal(window.closeKnown, true)
    assert.ok(window.closedAt <= window.end + 1e-9)
  }
})

test('来源行精确：带行号的窗口逐条对上轴行的角色与技能', () => {
  for (const [input, result] of [[zanfei, zanfeiRun], [jin, jinRun]]) {
    let checked = 0
    for (const window of result.buffWindowHistory) {
      if (!Number.isInteger(window.sourceRowIdx)) continue
      const row = input.rows[window.sourceRowIdx]
      assert.ok(row, `来源行越界：${window.id} → ${window.sourceRowIdx}`)
      if (window.sourceAction) assert.equal(window.sourceAction.skillId, row.skill)
      else if (!window.sourceDerived) {
        assert.equal(row.chr, window.sourceChrKey, `${window.id} 角色不符`)
        assert.equal(row.skill, window.sourceSkillId, `${window.id} 技能不符`)
      }
      assert.equal(window.sourceKind, 'skill')
      checked++
    }
    assert.ok(checked >= 10, `应覆盖足够多的来源行，实际 ${checked}`)
  }
})

test('来源不明：常驻预加载窗口显式标记，不被猜成某一行', () => {
  const unknowns = zanfeiRun.buffWindowHistory.filter(window => window.sourceKind === 'unknown')
  assert.ok(unknowns.length >= 1)
  for (const window of unknowns) {
    assert.equal(window.sourceRowIdx, null)
    assert.equal(window.sourceChr, '')
    assert.equal(window.sourceSkillId, '')
    assert.equal(window.closeKnown, false)
  }
  // 自动派生行（repeat / 召唤）没有轴行下标，但技能仍按 srcSkill 记录 —— 行号保持 null 不猜。
  const derived = jinRun.buffWindowHistory.filter(window => window.sourceKind === 'skill' && window.sourceRowIdx === null)
  for (const window of derived) assert.notEqual(window.sourceSkillId, '')
})

test('双条件窗：真实标记合并且逐击消费，不把同窗重算记成刷新', () => {
  const input = { version:1, team:{main:'绯雪',sub1:'洛瑟菈',sub2:'穗穗'}, rows:[
    {t:1,chr:'穗穗',skill:'e11',mult:null,times:1,res:0},
    {t:2,chr:'穗穗',skill:'延1',mult:null,times:1,res:0},
    {t:3,chr:'洛瑟菈',skill:'变01',mult:null,times:1,res:0},
    {t:4,chr:'绯雪',skill:'a01',mult:null,times:1,res:0},
    {t:10,chr:'绯雪',skill:'a01',mult:null,times:1,res:0},
  ], loadout:Object.fromEntries(['绯雪','洛瑟菈','穗穗'].map(chr=>[chr,{set:'none',slots:[],weaponName:chr==='穗穗'?'栖霞饮露':'',weapon:1,fixedAtk:true,chain:0}])) }
  const result = simulateAxis(input)
  const windows = result.buffWindowHistory.filter(w=>w.id==='wp:穗穗:0')
  assert.equal(windows.length,1)
  const window = windows[0]
  assert.equal(window.triggerConfirmed,true)
  assert.equal(window.refreshCount,0)
  assert.equal(window.closeReason,'delete')
  assert.deepEqual(window.conditions.map(c=>c.name),['霜渐效应','生漪'])
  assert.ok(window.conditions.every(c=>Number.isFinite(c.at)&&Number.isFinite(c.until)))
  assert.deepEqual(window.consumedHits.map(h=>h.rowIdx),[2,3])
  assert.ok(window.consumedHits.every(h=>h.zone==='atk'&&h.value===0.2))
  assert.equal(window.lifecycle[0].state,'triggered')
  assert.ok(window.lifecycle.some(e=>e.state==='consumed'))
  assert.equal(window.status,'cleared')
})

test('预加载常驻窗真实存在且可消费，触发来源未确认不冒充候选', () => {
  const unknown = zanfeiRun.buffWindowHistory.find(w => !w.triggerConfirmed && w.consumedHits.length > 0)
  assert.ok(unknown)
  assert.equal(unknown.windowConfirmed, true)
  assert.equal(unknown.triggerConfirmed, false)
  assert.ok(['active', 'consumed', 'cleared', 'expired'].includes(unknown.status))
})

test('消费身份：同刻同行同乘区多段与无 hitId 路径均不得吞并', () => {
  const body = buffWindowTraceSource.match(/function _bwConsume\(id, hit, read\) \{[\s\S]*?\n    \}/)[0]
  const rec = { consumedHits: [] }, trace = { open: new Map([['a', rec]]) }
  const fn = new Function('_bwTrace', '_bwLifecycle', '_bwText', `let _bwHitSeq = 0; ${body}; return _bwConsume;`)(trace, () => {}, String)
  fn('a', { t: 1, rowIdx: 2, hitId: 11 }, { zone: 'atk', value: 0.2 })
  fn('a', { t: 1, rowIdx: 2, hitId: 12 }, { zone: 'atk', value: 0.2 })
  fn('a', { t: 1, rowIdx: 2 }, { zone: 'atk', value: 0.2 })
  fn('a', { t: 1, rowIdx: 2 }, { zone: 'atk', value: 0.2 })
  assert.deepEqual(rec.consumedHits.map(h => h.hitId), [11, 12, 1, 2])
})

test('实例边界：先到期不计刷新覆盖，活跃同实例刷新，活跃异实例覆盖', () => {
  const identity = buffWindowTraceSource.match(/function _bwIdentity\(value\) \{[\s\S]*?\n    \}/)[0]
  const boundary = buffWindowTraceSource.match(/function _bwSetBoundary\(prev, value\) \{[\s\S]*?\n    \}/)[0]
  const fn = new Function('_bwText', `${identity}\n${boundary}; return _bwSetBoundary;`)(String)
  const prev = { end: 5, instanceIdentity: JSON.stringify(['atk', 0.2, null, null, null]) }
  assert.deepEqual(fn(prev, { start: 5, zone: 'atk', value: 0.3 }), { at: 5, reason: 'expire' })
  assert.deepEqual(fn(prev, { start: 4, zone: 'atk', value: 0.2 }), { at: 4, reason: 'refresh' })
  assert.deepEqual(fn(prev, { start: 4, zone: 'atk', value: 0.3 }), { at: 4, reason: 'overwrite' })
})

test('窗口记录的字段齐全且序号唯一递增', () => {
  const history = zanfeiRun.buffWindowHistory
  const required = ['id', 'name', 'start', 'end', 'closedAt', 'closeReason', 'closeKnown', 'sourceChr',
    'sourceChrKey', 'sourceSkillId', 'sourceSkillName', 'sourceEvent', 'sourceRowIdx', 'sourceKind',
    'triggerConfirmed', 'windowConfirmed', 'triggerMode', 'triggerAt', 'sourceDerived', 'sourceAction', 'sequence']
  const sequences = history.map(window => window.sequence)
  assert.equal(new Set(sequences).size, sequences.length)
  assert.deepEqual(sequences, [...sequences].sort((a, b) => a - b))
  for (const window of history) {
    for (const key of required) assert.ok(Object.hasOwn(window, key), `${window.id} 缺字段 ${key}`)
    assert.ok(Number.isFinite(window.start))
    assert.ok(window.end === null || window.end >= window.start - 1e-9)
    assert.ok(window.closedAt === null || Number.isFinite(window.closedAt))
  }
})
