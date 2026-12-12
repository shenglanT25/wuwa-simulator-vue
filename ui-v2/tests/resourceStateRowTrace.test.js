import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { getCatalog, getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { importAxisCard } from '../src/rotation/importAxisCard.js'
import { selectResourceFlow } from '../src/rotation/resourceFlow.js'

// ★ H3（2026-12-12）：「资源台账在第一个派生/重复事件就闭合来源行」的回归口。
//   口径（`ui-v2/build/resourceStateSource.js` ②）：同一轴行的连续事件（动作起点 + 段 / 协同 / 定时序列 /
//   同次施放追加段）合并成同一条记录；派生事件用构建旁路记下的 `srcRow` 认领来源行，**不是** `hits[].rowIdx`
//   —— 后者会把这部分伤害并入「行直伤」，改变既有显示口径（0545 §2.5 裁定不在本批做）。
//   钉三件事：① 末刻接住最后一跳；② 本行前/后/差值覆盖整行（不是首跳截断）；③ after 覆盖仍在下一真实行边界写。
const dir = new URL('../../_scripts/baseline/rotations/', import.meta.url)
const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })

/** 达妮娅 r31 = 蚀域（`repeat` 每 4 秒一跳、窗口 30 秒）：派生跳不带 `_rowIdx`，只带 `srcRow`。 */
function daniaAxis(extra = {}) {
  return {
    version: 1, team: { main: '达妮娅', sub1: '千咲', sub2: '守岸人' },
    rows: [row(1, '达妮娅', 'r31', { resourceStateOverrides: extra.after ?? null }), row(20, '达妮娅', 'a01')],
  }
}

test('H3 重复事件把来源行续到最后一跳，after 覆盖写在下一真实行边界', () => {
  const input = daniaAxis({ after: { after: { conformal: 0 } } })
  const result = simulateAxis(input)
  const hops = result.hits.filter(hit => hit.code === 'r11' && hit.t <= 17)
  assert.deepEqual(hops.map(hit => hit.t), [5, 9, 13, 17], '蚀域 4 跳（0~3 链 30/4 秒）')
  assert.ok(hops.every(hit => hit.rowIdx == null), '派生跳仍不并入行直伤（显示口径不变）')
  // 来源表把 4 跳都记在第 0 行 —— 台账必须跟着这张表，不能在第一跳就闭合
  const sources = result.autoSources.filter(([position]) => hops.some(hit => result.hits.indexOf(hit) === position))
  assert.deepEqual(sources.map(([, sourceRow]) => sourceRow), [0, 0, 0, 0])

  const own = result.resourceStateLedger.filter(entry => entry.rowIndex === 0)
  assert.equal(own.length >= 1, true)
  assert.equal(own[0].skill, 'r31')
  assert.equal(own[0].lastT, 17, '本行末刻 = 最后一跳，不是首跳')
  // 本行变化包含派生跳自己的资源流转（改前在 t=1 就截断：cores 只有 2）
  assert.equal(own[0].delta['达妮娅'].cores, 3)
  // after 覆盖仍只写一次，且下一行读到的是覆盖后的值
  assert.deepEqual(own[0].manualAfter, ['conformal'])
  assert.equal(own[0].after['达妮娅'].conformal, 0)
  const next = result.resourceStateLedger.find(entry => entry.rowIndex === 1)
  assert.equal(next.before['达妮娅'].conformal, 0)
  // 流转选择器按行号聚合多条记录：before=首条、delta=逐条之和
  const flow = selectResourceFlow(getRowSettings(input, 0, result)).find(item => item.key === 'cores')
  assert.equal(flow.before, 0)
  assert.equal(flow.delta, own.reduce((sum, entry) => sum + (entry.delta?.['达妮娅']?.cores ?? 0), 0))
})

test('H3 协同召唤：末刻接住最后一次召唤，且不给同一行刷重复的诊断项', () => {
  const input = {
    version: 1, team: { main: '坎特蕾拉', sub1: '千咲', sub2: '守岸人' },
    rows: [row(1, '坎特蕾拉', 'a41'), row(6, '坎特蕾拉', 'a01'), row(12, '坎特蕾拉', 'a02'), row(24, '坎特蕾拉', 'a03')],
  }
  const result = simulateAxis(input)
  const summons = result.autoSources.filter(([, sourceRow]) => sourceRow === 0).map(([position]) => result.hits[position])
  assert.ok(summons.length >= 2, '水母召唤应记在第 0 行名下')
  const lastSummonT = Math.max(...summons.map(hit => hit.t))
  const lastT = Math.max(...result.resourceStateLedger.filter(entry => entry.rowIndex === 0).map(entry => entry.lastT))
  assert.ok(Math.abs(lastT - lastSummonT) < 1e-9, `台账末刻 ${lastT} 应等于最后一次召唤 ${lastSummonT}`)
  // 诊断面：同一行的「生成未知」不能因为多条追随记录而重复（与 H3 改前的异常面逐位相同）
  const gen = result.resourceAnomalies.genRows[0] ?? []
  const seen = new Set()
  for (const item of gen) {
    const key = `${item.chr}|${item.rid}`
    assert.equal(seen.has(key), false, `第 1 步的生成项重复：${key}`)
    seen.add(key)
  }
})

test('H3 全库不变量：任一台账行的末刻不早于该行最后一笔被归属的命中', () => {
  const catalog = getCatalog()
  const failures = []
  let cards = 0
  for (const file of readdirSync(dir).filter(name => name.endsWith('.json')).sort()) {
    const result = simulateAxis(importAxisCard(readFileSync(new URL(encodeURIComponent(file), dir), 'utf8'), catalog))
    cards++
    const attributed = new Map()
    for (const hit of result.hits) {
      if (hit.rowIdx == null) continue
      attributed.set(hit.rowIdx, Math.max(attributed.get(hit.rowIdx) ?? -Infinity, hit.t))
    }
    for (const [position, sourceRow] of result.autoSources) {
      const hit = result.hits[position]
      if (!hit) continue
      attributed.set(sourceRow, Math.max(attributed.get(sourceRow) ?? -Infinity, hit.t))
    }
    const lastT = new Map()
    for (const entry of result.resourceStateLedger) {
      lastT.set(entry.rowIndex, Math.max(lastT.get(entry.rowIndex) ?? -Infinity, entry.lastT))
    }
    for (const [rowIndex, t] of attributed) {
      const seen = lastT.get(rowIndex)
      if (seen == null || seen + 1e-9 < t) failures.push(`${file} 第 ${rowIndex + 1} 步：台账末刻 ${seen} < 最后一击 ${t}`)
    }
  }
  assert.equal(cards >= 400, true, '存量轴卡数量下限')
  assert.deepEqual(failures, [], '台账末刻早于本行最后一击')
})
