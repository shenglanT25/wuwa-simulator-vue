import assert from 'node:assert/strict'
import test from 'node:test'
import { getPresetInput, simulateAxis } from '../src/engine/bridge.js'
import { selectFollowUps } from '../src/rotation/followUps.js'

const sum = hits => hits.reduce((total, hit) => total + hit.dmg, 0)
const rowsOf = (input, result) => result.rows.map((row, rowIndex) => ({
  rowIndex, key: `row-${rowIndex}`, t: input.rows[rowIndex].t, chr: input.rows[rowIndex].chr, direct: row.direct,
}))
const sourcesByCode = (result, code) => result.hits
  .map((hit, position) => ({ hit, position, source: result.autoSources.find(([index]) => index === position) }))
  .filter(item => item.hit.code === code && item.hit.rowIdx == null)

test('派生归属只认引擎记录的来源行：折枝墨鹤归 r1，今汐追加段归各自的 e42', () => {
  const input = getPresetInput('plan_jin')
  const result = simulateAxis(input)
  const rows = rowsOf(input, result)
  const followUps = selectFollowUps(rows, result)
  const mohe = sourcesByCode(result, 'a11')
  assert.equal(mohe.length, 21)
  assert.ok(mohe.every(({ source }) => source?.[1] === 5 && source[2] === 'auto'),
    '墨鹤应由第 6 步 r1 的施放生成')

  const bucket = followUps.byRowIndex.get(5)
  assert.equal(bucket.count, 21)
  assert.equal(bucket.auto, 21)
  assert.equal(bucket.attach, 0)
  assert.equal(bucket.total, sum(mohe.map(item => item.hit)))
  assert.equal(bucket.until, Math.max(...mohe.map(item => item.hit.t)))
  assert.equal(followUps.unattributed.length, 0)

  const attached = sourcesByCode(result, 'e41')
  assert.deepEqual(attached.map(item => [item.source?.[1], item.source?.[2]]), [[25, 'attach'], [46, 'attach']])
  for (const { hit, source } of attached) {
    const own = followUps.byRowIndex.get(source[1])
    assert.equal(own.count, 1)
    assert.equal(own.attach, 1)
    assert.equal(own.total, hit.dmg)
  }

  // 汇总只做拆分视图：行直伤 + 派生 + 未归属 = 引擎总伤害，没有重复计入。
  const derived = [...followUps.byRowIndex.values()].reduce((total, item) => total + item.total, 0)
  const direct = rows.reduce((total, row) => total + row.direct, 0)
  assert.ok(Math.abs(direct + derived + sum(followUps.unattributed) - result.total) < 1e-6)
  // 来源表不改变命中账本：命中对象与原版字段一致，没有新增计算字段。
  assert.equal(Object.hasOwn(result.hits[0], 'autoSrc'), false)
})

test('没有来源记录的命中不猜归属，只按秒列为来源未确认', () => {
  const input = getPresetInput('plan_jin')
  const result = simulateAxis(input)
  const rows = rowsOf(input, result)
  // 抹掉来源表，模拟账本只留下施放类型与自动标记。
  const stripped = { ...result, autoSources: [] }
  const followUps = selectFollowUps(rows, stripped)
  assert.equal(followUps.byRowIndex.size, 0, '同角色/施放类型/最近施放都不能单独证明来源')
  assert.equal(followUps.items.length, 0)
  assert.equal(followUps.unattributed.length, 23)
  assert.equal(followUps.unknownSeconds.reduce((total, group) => total + group.hits.length, 0), 23)
  const e41Seconds = followUps.unknownSeconds
    .filter(group => group.hits.some(hit => hit.code === 'e41')).map(group => group.second)
  assert.deepEqual(e41Seconds, [14, 26], '今汐追加段只按秒展示，不挂到 e42 行')
  for (const group of followUps.unknownSeconds) {
    assert.equal(group.total, sum(group.hits))
    assert.ok(group.hits.every(hit => Math.floor(hit.t) === group.second))
  }
})

test('两次释放各自归自己的派生，跨窗口不串行也不重复', () => {
  const rows = [
    { rowIndex: 0, key: 'a', t: 1, chr: 'zhe', direct: 0 },
    { rowIndex: 1, key: 'b', t: 10, chr: 'zhe', direct: 0 },
  ]
  const result = { hits: [
    { idx: 1, t: 2, chr: 'zhe', code: 'a11', name: '墨鹤伤害', dmg: 10 },
    { idx: 2, t: 11, chr: 'zhe', code: 'a11', name: '墨鹤伤害', dmg: 20 },
    { idx: 3, t: 12, chr: 'zhe', code: 'a11', name: '墨鹤伤害', dmg: 30 },
  ], autoSources: [[0, 0, 'auto'], [1, 1, 'auto'], [2, 1, 'auto']] }
  const followUps = selectFollowUps(rows, result)
  assert.equal(followUps.byRowIndex.get(0).total, 10)
  assert.equal(followUps.byRowIndex.get(0).count, 1)
  assert.equal(followUps.byRowIndex.get(1).total, 50)
  assert.equal(followUps.byRowIndex.get(1).count, 2)
  assert.deepEqual(followUps.items.map(item => item.ownerRowIndex), [0, 1, 1])
})

test('来源行不在当前轴时退回未确认，不挂到任何相邻行', () => {
  const rows = [{ rowIndex: 0, key: 'a', t: 1, chr: 'zhe', direct: 0 }]
  const result = { hits: [
    { idx: 1, t: 2, chr: 'zhe', code: 'a11', name: '墨鹤伤害', dmg: 10 },
  ], autoSources: [[0, 7, 'auto']] }
  const followUps = selectFollowUps(rows, result)
  assert.equal(followUps.byRowIndex.size, 0)
  assert.equal(followUps.unattributed.length, 1)
  assert.equal(followUps.unknownSeconds[0].total, 10)
})

test('真实预设里原版总伤未被来源记录改变', () => {
  // ★ default-full-resources（2026-12-10）：赞妮余烬默认满值 60 ⇒ 赞菲光 2,319,469 → 2,483,901
  // ★ multiplier-pool-resources（2026-12-10）：今汐韶光默认满值 50 ⇒ 今折守 1,091,341 → 1,134,033（同 bridge.test）
  // ★ resource-anomaly-consumption（2026-12-11）：Wu 拍「已知生成按实际消耗」——焰光/烈阳余烬/韶光
  //   的 `init` 由满值改回 0（起手不假装满值），三张卡逐行回到「轴内真生成」口径：
  //     plan_jin     1,134,033 → **1,091,341**（韶光 50→0，e42 消耗层数 50→41，44.54×9 = 400.86% 倍率增量消失）
  //     plan_zanfei  2,483,901 → **2,319,469**（余烬 60→0，赞妮第 13 步后段余烬加成的 164,432 点消失）
  //   这就是 default-full 批的精确反向，除这两张卡外无其它预设变化（见 _work/resource-anomaly-consumption-2026-12-11.md）。
  for (const [id, total] of [['plan_jin', 1091341], ['plan_zanfei', 2319469]]) {
    const result = simulateAxis(getPresetInput(id))
    assert.ok(Math.abs(result.total - total) < 1, `${id} 总伤应保持 ${total}，实际 ${result.total}`)
  }
})