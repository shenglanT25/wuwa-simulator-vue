import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { buildBuffLanes, buildBuffLanesFromRows } from '../src/rotation/buffLaneModel.js'

// 真实引擎：两条预设覆盖「同一 id 反复刷新」与「同 id 换定义覆盖 / 删除闭合」两种形状。
const zanfei = getPresetInput('plan_zanfei')
const jin = getPresetInput('plan_jin')
const zanfeiRun = simulateAxis(zanfei)
const jinRun = simulateAxis(jin)
const windowsOf = (result, id) => result.buffWindowHistory.filter(window => window.id === id)
const laneOf = (model, id) => model.lanes.find(lane => lane.windows.some(window => window.id === id))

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
      assert.equal(row.chr, window.sourceChrKey, `${window.id} 角色不符`)
      assert.equal(row.skill, window.sourceSkillId, `${window.id} 技能不符（自动派生行应取 srcSkill）`)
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

test('永久 Buff 钳制到轴长：常驻窗口画到 duration 且排在最后一列', () => {
  const members = getTeamView(zanfei)
  const model = buildBuffLanes(zanfeiRun.buffWindowHistory, members, zanfeiRun.duration)
  const permanents = model.windows.filter(window => window.permanent)
  assert.ok(permanents.length >= 1)
  for (const window of permanents) {
    assert.equal(window.end, model.duration)
    assert.equal(window.clipped, true)
    assert.ok(window.start >= 0)
  }
  assert.equal(model.lanes.at(-1).kind, 'unknown')
  assert.equal(model.lanes.at(-1).label, '来源不明')
  assert.deepEqual(model.windows.filter(window => window.kind === 'unknown').map(window => window.track).sort(),
    permanents.map((_, index) => index))
})

test('同来源技能同列、不同来源右排、同列重叠上下错开', () => {
  const members = getTeamView(zanfei)
  const model = buildBuffLanes(zanfeiRun.buffWindowHistory, members, zanfeiRun.duration)
  const third = model.lanes.find(lane => lane.key === 'skill|zan|a3')
  assert.ok(third, '赞妮第三段应有一列')
  assert.deepEqual([...new Set(third.windows.map(window => window.id))].sort(),
    ['wp:zan:0', 'wp:zan:1', 'zan_set5_crit'])
  assert.equal(third.label, '赞妮·第三段伤害')
  // 三条同刻开窗 ⇒ 必须错开成三行
  assert.equal(third.trackCount, 3)
  assert.deepEqual(third.windows.map(window => window.track).sort(), [0, 1, 2])
  // 不同技能单独成列（右排），同一 buff 因来源技能不同分列
  const fourth = model.lanes.find(lane => lane.key === 'skill|zan|a4')
  assert.notEqual(fourth.order, third.order)
  assert.ok(fourth.order > third.order)
  // 同列不重叠的窗口不堆叠
  const z11 = model.lanes.find(lane => lane.key === 'skill|zan|z11')
  assert.equal(z11.trackCount, 1)
  assert.deepEqual([...new Set(z11.windows.map(window => window.track))], [0])
})

test('模型返回值：lane 来源行、sourceRowIdx 索引与 colorKey 一致', () => {
  const members = getTeamView(zanfei)
  const model = buildBuffLanes(zanfeiRun.buffWindowHistory, members, zanfeiRun.duration)
  assert.equal(model.duration, zanfeiRun.duration)
  assert.equal(model.windows.length, zanfeiRun.buffWindowHistory.length)
  for (const lane of model.lanes) {
    assert.equal(model.colorKey[lane.key], lane.colorKey)
    for (const row of lane.sourceRowIdxs) assert.ok(lane.sourceRowIdx === null || row >= 0)
    if (lane.sourceRowIdxs.length) assert.equal(lane.sourceRowIdx, lane.sourceRowIdxs[0])
    for (const window of lane.windows) {
      assert.equal(window.laneKey, lane.key)
      assert.equal(window.colorKey, lane.colorKey)
      assert.ok(window.end >= window.start)
    }
  }
  const first = zanfeiRun.buffWindowHistory.find(window => Number.isInteger(window.sourceRowIdx))
  const bucket = model.sourceRowIdx.get(first.sourceRowIdx)
  assert.ok(bucket.some(window => window.id === first.id && window.sequence === first.sequence))
  assert.equal(model.colorKey['skill|zan|a3'], 'zan·a3')
  assert.equal(laneOf(model, 'wp:zan:0').skillName, '第三段伤害')
})

test('模型对事件来源按事件类型分组，并对齐声明的右端', () => {
  const history = [
    { id: 'ev_buff', name: '受击后减伤', start: 2, end: 8, closedAt: null, closeReason: '', closeKnown: false,
      sourceChr: '今汐', sourceChrKey: 'jin', sourceSkillId: '', sourceSkillName: '', sourceEvent: 'damaged',
      sourceRowIdx: 3, sourceKind: 'event', sequence: 1 },
    { id: 'open_buff', name: '未闭合', start: 1, end: 40, closedAt: null, closeReason: '', closeKnown: false,
      sourceChr: '今汐', sourceChrKey: 'jin', sourceSkillId: 'e01', sourceSkillName: '虹彩', sourceEvent: '',
      sourceRowIdx: 1, sourceKind: 'skill', sequence: 2 },
    { id: 'cut_buff', name: '被删', start: 3, end: 30, closedAt: 30, closeReason: 'delete', closeKnown: false,
      sourceChr: '今汐', sourceChrKey: 'jin', sourceSkillId: 'e01', sourceSkillName: '虹彩', sourceEvent: '',
      sourceRowIdx: 2, sourceKind: 'skill', sequence: 3 },
  ]
  const model = buildBuffLanes(history, [], 20)
  assert.equal(model.duration, 20)
  const event = model.lanes.find(lane => lane.kind === 'event')
  assert.equal(event.label, '今汐·受击')
  assert.deepEqual(event.sourceRowIdxs, [3])
  const skill = model.lanes.find(lane => lane.key === 'skill|jin|e01')
  assert.equal(skill.label, '今汐·虹彩')
  // closeKnown=false 的删除保留声明 end；未闭合窗口也画到声明 end；两者都钳到轴长
  const cut = model.windows.find(window => window.id === 'cut_buff')
  assert.equal(cut.closeReason, 'delete')
  assert.equal(cut.closeKnown, false)
  assert.equal(cut.end, 20)
  assert.equal(model.windows.find(window => window.id === 'open_buff').end, 20)
  assert.equal(model.windows.find(window => window.id === 'ev_buff').end, 8)
})

test('窗口记录的字段齐全且序号唯一递增', () => {
  const history = zanfeiRun.buffWindowHistory
  const required = ['id', 'name', 'start', 'end', 'closedAt', 'closeReason', 'closeKnown', 'sourceChr',
    'sourceChrKey', 'sourceSkillId', 'sourceSkillName', 'sourceEvent', 'sourceRowIdx', 'sourceKind', 'sequence']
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

test('UI 适配器：buildBuffLanesFromRows(history, rows, sourceNames) 注入行名并给出 sourceName', () => {
  const rows = zanfei.rows.map((row, rowIndex) => ({
    rowIndex, t: row.t, chr: row.chr, skill: row.skill, chrName: row.chr === 'zan' ? '赞妮' : row.chr,
  }))
  const sourceNames = new Map([[12, '第三段伤害'], [16, '第四段伤害'], [23, '集中压制伤害']])
  const model = buildBuffLanesFromRows(zanfeiRun.buffWindowHistory, rows, sourceNames, { duration: zanfeiRun.duration })
  assert.equal(model.duration, zanfeiRun.duration)
  const third = model.lanes.find(lane => lane.key === 'skill|zan|a3')
  assert.equal(third.sourceName, '第三段伤害')
  assert.equal(third.label, '赞妮·第三段伤害')
  assert.equal(third.sourceRowIdx, 12)
  for (const window of third.windows) {
    assert.equal(window.buffId, window.id)
    assert.equal(window.buffName, window.name)
    assert.equal(window.sourceRowIdx, 12)
  }
  // 普通对象写法同样可用；未知来源列仍是最后一列
  const plain = buildBuffLanesFromRows(zanfeiRun.buffWindowHistory, rows, { 16: '第四段伤害' }, { duration: zanfeiRun.duration })
  assert.equal(plain.lanes.find(lane => lane.key === 'skill|zan|a4').sourceName, '第四段伤害')
  assert.equal(plain.lanes.at(-1).sourceName, '来源不明')
  // 没给名字时回落到引擎记录的技能名（不许把技能列做成空的）
  const bare = buildBuffLanesFromRows(zanfeiRun.buffWindowHistory, rows, {}, { duration: zanfeiRun.duration })
  assert.equal(bare.lanes.find(lane => lane.key === 'skill|zan|a3').sourceName, '第三段伤害')
})