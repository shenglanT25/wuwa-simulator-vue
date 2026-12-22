import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createPlanStore } from '../src/plans/planStore.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { collectRankingCandidates, computeRanking, filterAndSortRanking, rankingCacheKey } from '../src/ranking/axisRanking.js'
import { useAxisRanking } from '../src/ranking/useAxisRanking.js'

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`)
const candidate = (key, name, source, input) => ({ key, id: key, name, source, input, sourceLabel: source, team: '测试队伍', status: 'pending', error: '' })
const result = (total, duration) => ({ total, duration, direct: total * 0.8, effect: total * 0.2 })

function memory() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}

test('候选覆盖预设、自建方案和当前草稿，并统一注入当前资源规则', () => {
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => memory())
  workspace.saveAs('方案 A')
  team.changeLoadout('jin', 'chain', 3)
  workspace.saveAs('方案 B')
  const resourceRules = { a01: 10 }
  const rows = collectRankingCandidates({ catalog: team.catalog, workspace, team, resourceRules })
  assert.equal(rows.length, team.catalog.presets.length + workspace.plans.value.length + 1)
  assert.deepEqual(rows.map(row => row.source), [...team.catalog.presets.map(() => 'preset'), 'plan', 'plan', 'draft'])
  assert.equal(rows.filter(row => row.source === 'plan').length, 2)
  assert.equal(rows.at(-1).name, '当前草稿')
  assert.ok(rows.every(row => row.team && row.team !== '未知队伍'))
  assert.ok(rows.every(row => JSON.stringify(row.input.resourceRules) === JSON.stringify(resourceRules)))
  assert.deepEqual(rows.at(-1).load, { type: 'draft' })
})

test('分帧计算复用 simulateAxis，失败隔离且进度逐条推进', async () => {
  const rows = [candidate('a', 'A', 'preset', { id: 'a' }), candidate('b', 'B', 'plan', { id: 'b' }), candidate('c', 'C', 'draft', { id: 'c' })]
  const progress = []
  let frames = 0
  const computed = await computeRanking(rows, {
    resourceRules: {}, schedule: async () => { frames++ },
    simulateAxisFn: input => { if (input.id === 'b') throw new Error('故意失败'); return result(input.id === 'a' ? 100 : 300, 2) },
    onProgress: value => progress.push(value),
  })
  assert.equal(frames, 3)
  assert.deepEqual(computed.map(row => row.status), ['ready', 'error', 'ready'])
  assert.match(computed[1].error, /故意失败/)
  assert.equal(computed[0].dps, 50)
  assert.equal(computed[2].dps, 150)
  assert.deepEqual(progress.at(-1), { completed: 3, total: 3, current: 'C' })
})

test('缓存键包含输入与资源规则，变化后不命中旧结果', async () => {
  const cache = new Map()
  const rows = [candidate('a', 'A', 'preset', { id: 'a', rows: [] })]
  let calls = 0
  const simulateAxisFn = () => { calls++; return result(100, 2) }
  await computeRanking(rows, { resourceRules: { a01: 1 }, cache, schedule: async () => {}, simulateAxisFn })
  await computeRanking(rows, { resourceRules: { a01: 1 }, cache, schedule: async () => {}, simulateAxisFn })
  assert.equal(calls, 1)
  await computeRanking(rows, { resourceRules: { a01: 2 }, cache, schedule: async () => {}, simulateAxisFn })
  assert.equal(calls, 2)
  assert.notEqual(rankingCacheKey(rows[0].input, { a01: 1 }), rankingCacheKey(rows[0].input, { a01: 2 }))
  assert.equal(rankingCacheKey({ a: 1, b: 2 }, {}), rankingCacheKey({ b: 2, a: 1 }, {}))
})

test('搜索、来源筛选和四类排序正确，失败项始终置底', () => {
  const rows = [
    { ...candidate('a', '阿尔法', 'preset', {}), status: 'ready', total: 100, dps: 10, duration: 10 },
    { ...candidate('b', '贝塔', 'plan', {}), status: 'ready', total: 300, dps: 30, duration: 5 },
    { ...candidate('c', '伽马', 'draft', {}), status: 'ready', total: 200, dps: 20, duration: 20 },
    { ...candidate('d', '失败', 'plan', {}), status: 'error', total: 999, dps: 999, duration: 1 },
  ]
  assert.deepEqual(filterAndSortRanking(rows).map(row => row.key), ['b', 'c', 'a', 'd'])
  assert.deepEqual(filterAndSortRanking(rows, { sort: 'total' }).map(row => row.key), ['b', 'c', 'a', 'd'])
  assert.deepEqual(filterAndSortRanking(rows, { sort: 'duration' }).map(row => row.key), ['c', 'a', 'b', 'd'])
  assert.deepEqual(filterAndSortRanking(rows, { sort: 'name' }).map(row => row.key), ['a', 'b', 'c', 'd'])
  assert.deepEqual(filterAndSortRanking(rows, { source: 'plan' }).map(row => row.key), ['b', 'd'])
  assert.deepEqual(filterAndSortRanking(rows, { search: '伽' }).map(row => row.key), ['c'])
  assert.equal(filterAndSortRanking(rows)[0].rank, 1)
  assert.equal(filterAndSortRanking(rows).at(-1).rank, null)
})

test('取消信号立即停止，不把中断当计算失败', async () => {
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(computeRanking([candidate('a', 'A', 'preset', {})], { signal: controller.signal }), error => error.name === 'AbortError')
})

test('composable 刷新后给出可筛选结果，取消不保留旧行', async () => {
  const team = createTeamStore()
  const workspace = createPlanStore(team, () => memory())
  const ranking = useAxisRanking({ cache: new Map() })
  const context = { catalog: team.catalog, workspace, team, resourceRules: {} }
  const computed = await ranking.refresh(context, { schedule: async () => {} })
  assert.equal(computed.length, team.catalog.presets.length + 1)
  assert.equal(ranking.loading.value, false)
  assert.equal(ranking.filtered.value.length, computed.length)
  ranking.cancel()
  assert.equal(ranking.loading.value, false)
})

test('排行组件提供筛选、进度、失败态、载入事件与窄屏卡片契约', () => {
  const source = readFileSync(new URL('../src/ranking/AxisRankingView.vue', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../src/ranking/axisRanking.css', import.meta.url), 'utf8')
  assert.match(source, /defineEmits\(\['load'\]\)/)
  assert.match(source, /正在计算/)
  assert.match(source, /statusLabels/)
  assert.match(source, /@click="load\(row\)"/)
  assert.match(source, /class="ranking-cards"/)
  assert.doesNotMatch(source, /from ['"]\.\.\/plans\/planStore/)
  assert.match(css, /@media \(max-width: 720px\)/)
  assert.match(css, /\.ranking-cards \{ display: grid/)
})
