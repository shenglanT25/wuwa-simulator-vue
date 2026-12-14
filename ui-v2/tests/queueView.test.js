import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer } from './helpers/componentHost.js'
import { getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { queueFlowSummary, selectQueueFlow } from '../src/rotation/resourceFlow.js'

// ★ K1（parallel/dmg-queue-k1-pilot，2026-12-12）：**牌型队列**的界面读法。
//
// 守四件事：
//   ① 纯选择器 `selectQueueFlow`：最左 = 最早获得、`?` = 牌型未知的占位、计数/摘要/空队列；
//   ② 生产链路 `getRowSettings` 把引擎 `result.seq[角色]` 原样带进行检查器（没有 K1 队列的角色恒为 null）；
//   ③ `ResourceFlowSection` 真的渲染这一段（`data-queue-flow` / `data-queue` / `data-unknown`），
//      没有队列时不渲染（老角色零变化）；
//   ④ 弗洛洛【乐声】的引擎读数与界面读数一致（同一份 `result.seq`，不在界面里二次推导）。
//
// 口径：这一段**只读**——队列不进 `resourceStateOverrides` 覆盖面（覆盖仍只认 `res` / `stack`）。

const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })

/** 弗洛洛三行：从 0 枚起 弦乐 → 管乐 → 弦乐（每一步都能在 `result.seq` 里逐张核）。 */
function leshengAxis() {
  return {
    version: 1,
    team: { main: '弗洛洛', sub1: '坎特蕾拉', sub2: '折枝' },
    rows: [row(1, '弗洛洛', 'a03', { fllLs: 0 }), row(2, '弗洛洛', 'e01'), row(3, '弗洛洛', 'a03')],
  }
}

test('selectQueueFlow：最左=最早获得 / ? = 牌型未知 / 摘要与计数', () => {
  const lines = selectQueueFlow({
    乐声: { max: 6, types: ['弦乐', '管乐', '彩乐'], unknown: '?', entries: ['?', '弦乐', '管乐', '弦乐'] },
  })
  assert.equal(lines.length, 1)
  const line = lines[0]
  assert.equal(line.list, '乐声')
  assert.equal(line.n, 4)
  assert.equal(line.max, 6)
  assert.equal(line.front, '?')
  assert.equal(line.unknownCount, 1)
  assert.deepEqual(line.counts, { 弦乐: 2, 管乐: 1, 彩乐: 0, '?': 1 })
  assert.equal(line.text, '乐声 4/6：? 弦乐 管乐 弦乐')
  assert.equal(queueFlowSummary(lines), '乐声 4/6')

  const empty = selectQueueFlow({ 乐声: { max: 6, types: ['弦乐', '管乐'], unknown: '?', entries: [] } })
  assert.equal(empty[0].text, '乐声 0/6：（空）')

  assert.deepEqual(selectQueueFlow(null), [])
  assert.deepEqual(selectQueueFlow({}), [])
  assert.deepEqual(selectQueueFlow({ 坏: null }), [])
  assert.equal(queueFlowSummary([]), '')
})

test('getRowSettings 把 result.seq 原样带进行检查器（无 K1 队列的角色恒 null）', () => {
  const input = leshengAxis()
  const result = simulateAxis(input)
  assert.deepEqual(result.seq?.['弗洛洛']?.['乐声']?.entries, ['弦乐', '管乐', '弦乐'])
  // 口径：`result.seq` 是**轴末终态**（引擎不给逐行快照）⇒ 每一行读到的都是同一份终态；
  //   逐行快照（`resourceStateLedger` 里带 seq）是后续项，见 `_work\dmg-queue-k1-pilot.md` §待裁。
  const settings0 = getRowSettings(input, 0, result)
  const settings1 = getRowSettings(input, 1, result)
  assert.deepEqual(settings0.seq['乐声'].entries, settings1.seq['乐声'].entries)
  assert.deepEqual(settings1.seq['乐声'].entries, ['弦乐', '管乐', '弦乐'])
  assert.equal(settings1.seq['乐声'].max, 6)
  assert.deepEqual(settings1.seq['乐声'].types, ['弦乐', '管乐', '彩乐'])
  assert.equal(settings1.seq['乐声'].unknown, '?')

  // 队友（坎特蕾拉）没有 K1 队列 ⇒ 不出现
  const teammate = { version: 1, team: input.team, rows: [row(1, '坎特蕾拉', 'a01')] }
  const mateSettings = getRowSettings(teammate, 0, simulateAxis(teammate))
  assert.equal(mateSettings.seq, null)
})

test('ResourceFlowSection 渲染牌型队列（只读、有队列才渲染）', async (t) => {
  const server = await componentServer(t)
  const { default: Section } = await server.ssrLoadModule('/src/rotation/ResourceFlowSection.vue.test-client.js')
  const input = leshengAxis()
  const result = simulateAxis(input)
  const settings = getRowSettings(input, 1, result)
  const html = await renderToString(createSSRApp(Section, { settings, save: () => '' }))
  assert.match(html, /data-queue-flow/)
  assert.match(html, /data-queue-scope="end"/)                     // 口径：轴末终态（不是逐行）
  assert.match(html, /data-queue="乐声"/)
  assert.match(html, /data-queue-n="3"/)
  assert.match(html, /牌型队列（轴末终态）· 乐声 3\/6/)              // 标题摘要逐字
  assert.match(html, /data-unknown="no"/)                          // 三张真牌型
  assert.match(html, /弦乐/) // 第一格
  assert.match(html, /管乐/) // 第二格
  // 没有 K1 队列的角色：整段不渲染
  const teammate = { version: 1, team: input.team, rows: [row(1, '坎特蕾拉', 'a01')] }
  const mateHtml = await renderToString(createSSRApp(Section, {
    settings: getRowSettings(teammate, 0, simulateAxis(teammate)), save: () => '',
  }))
  assert.doesNotMatch(mateHtml, /data-queue-flow/)
})

test('界面读数与引擎读数同源（不在界面里二次推导）', () => {
  const input = leshengAxis()
  const result = simulateAxis(input)
  const settings = getRowSettings(input, 2, result)
  const lines = selectQueueFlow(settings.seq)
  assert.equal(lines.length, 1)
  assert.deepEqual(lines[0].entries, result.seq['弗洛洛']['乐声'].entries)
  assert.equal(lines[0].text, '乐声 3/6：弦乐 管乐 弦乐')
})
