import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import {
  buildChartSlices, chainCompositionView, chainVariantInput, computeChainCompositions,
  currentChainOf, filterActorRecords, filterRecordsForMode, timingScope,
} from '../src/analysis/damageComposition.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

const summary = {
  practicalStart: 0, practicalEnd: 10,
  loopStart: 2, loopEnd: 5,
}
const records = [
  { key: 'r0', t: 0, actor: 'a', actorName: '甲', kind: 'hit', name: '一段', damage: 10, type: '普攻', element: '冷凝', hit: { code: 'a1' } },
  { key: 'r1', t: 2, actor: 'a', actorName: '甲', kind: 'hit', name: '二段', damage: 20, type: '普攻', element: '冷凝', hit: { code: 'a2' } },
  { key: 'r2', t: 4.5, actor: 'b', actorName: '乙', kind: 'hit', name: '技', damage: 30, type: '共鸣技能', element: '衍射', hit: { code: 'e1' } },
  { key: 'r3', t: 9, actor: 'b', actorName: '乙', kind: 'effect', name: '光噪效应', damage: 40, type: '异常效应', element: '衍射' },
  { key: 'r4', t: 10, actor: 'a', actorName: '甲', kind: 'hit', name: '超时', damage: 50, type: '普攻', element: '冷凝', hit: { code: 'a1' } },
  { key: 'r5', t: null, actor: 'b', actorName: '乙', kind: 'hit', name: '未记录', damage: 5, type: '普攻', element: '衍射', hit: { code: 'a1' } },
]

test('伤害构成三口径：实战/循环用半开区间，理想按整轴或所选区间，并可与分析区间取交集', () => {
  const ideal = filterRecordsForMode(records, summary, 'ideal')
  assert.equal(ideal.scope.configured, true)
  assert.equal(ideal.records.length, records.length)
  assert.equal(ideal.records.reduce((sum, item) => sum + item.damage, 0), 155)

  const practical = filterRecordsForMode(records, summary, 'practical')
  assert.deepEqual(practical.records.map(item => item.key), ['r0', 'r1', 'r2', 'r3', 'r5'])
  assert.equal(practical.scope.start, 0)
  assert.equal(practical.scope.end, 10)
  assert.equal(practical.records.reduce((sum, item) => sum + item.damage, 0), 105)

  const loop = filterRecordsForMode(records, summary, 'loop')
  assert.deepEqual(loop.records.map(item => item.key), ['r1', 'r2'])
  assert.equal(loop.records.reduce((sum, item) => sum + item.damage, 0), 50)
  assert.match(timingScope(summary, 'loop').text, /2–5 秒/)

  const range = { start: 3, end: 9 }
  const idealRange = filterRecordsForMode(records, summary, 'ideal', range)
  assert.deepEqual(idealRange.records.map(item => item.key), ['r2', 'r3'])
  const practicalRange = filterRecordsForMode(records, summary, 'practical', range)
  assert.deepEqual(practicalRange.records.map(item => item.key), ['r2', 'r3'])
  assert.equal(practicalRange.scope.start, 3)
  assert.equal(practicalRange.scope.end, 9)

  // 反向自证：未配置循环段时循环口径必须为空并给出提示，不能偷偷回落到实测/理想。
  const noLoop = filterRecordsForMode(records, { practicalStart: 0, practicalEnd: 10, loopStart: null, loopEnd: null }, 'loop')
  assert.equal(noLoop.scope.configured, false)
  assert.equal(noLoop.records.length, 0)
  assert.match(noLoop.scope.hint, /循环段/)
  assert.match(timingScope(summary, 'loop').hint, /半开区间/)
})

test('归类切片、角色筛选与其它项合并没有丢失配额', () => {
  const actorFiltered = filterActorRecords(records, 'a')
  assert.deepEqual(actorFiltered.map(item => item.key), ['r0', 'r1', 'r4'])
  assert.deepEqual(filterActorRecords(records, 'unknown').map(item => item.key), [])
  const items = [
    { key: 'a', label: '甲', damage: 60, ratio: .6 },
    { key: 'b', label: '乙', damage: 30, ratio: .3 },
    { key: 'c', label: '丙', damage: 10, ratio: .1 },
    { key: 'z', label: '零', damage: 0, ratio: 0 },
  ]
  const slices = buildChartSlices(items, 2)
  assert.equal(slices.length, 3)
  assert.equal(slices.at(-1).key, '__other')
  assert.equal(slices.at(-1).damage, 10)
  assert.equal(slices.reduce((sum, item) => sum + item.damage, 0), 100)
  assert.ok(slices.every(slice => typeof slice.color === 'string' && slice.color.length > 0))
  assert.deepEqual(buildChartSlices(items, 10).map(item => item.key), ['a', 'b', 'c'])
})

test('共鸣链变体只改目标队员的链，不动原输入，并同步 loadout/cardChain/mateChains', () => {
  const input = {
    version: 1, team: { main: 'a', sub1: 'b', sub2: 'c' },
    cardChain: { key: 'a', value: 0 }, mateChains: { b: 1, c: 2 },
    loadout: { 甲: { chain: 0, weapon: 1 }, b: { chain: 1, weapon: 5 }, c: { chain: 2 } },
    rows: [{ t: 0, chr: 'a', skill: 'a1' }],
  }
  const members = [
    { slot: 'main', key: 'a', name: '甲', chain: 0 },
    { slot: 'sub1', key: 'b', name: '乙', chain: 1 },
    { slot: 'sub2', key: 'c', name: '丙', chain: 2 },
  ]
  const before = JSON.stringify(input)
  assert.equal(currentChainOf(input, members[0], 0), 0)
  const main = chainVariantInput(input, members[0], 6, 0)
  assert.equal(main.loadout.a.chain, 6)
  assert.equal(Object.hasOwn(main.loadout, '甲'), false)
  assert.deepEqual(main.cardChain, { key: 'a', value: 6 })
  assert.deepEqual(main.mateChains, { b: 1, c: 2 })
  const sub = chainVariantInput(input, members[2], 4, 2)
  assert.equal(sub.loadout.c.chain, 4)
  assert.equal(sub.mateChains.c, 4)
  assert.equal(sub.cardChain.value, 0)
  assert.notEqual(main, input)
  assert.equal(JSON.stringify(input), before)
  assert.throws(() => chainVariantInput(input, members[0], 8), /0–6/)
})

test('共鸣链按需计算：每条链只模拟一次、结果可缓存、可取消、切换视图不重算', async () => {
  const input = {
    version: 1, team: { main: 'a', sub1: 'b', sub2: null }, cardChain: { key: 'a', value: 0 },
    loadout: { a: { chain: 0, weapon: 1 }, b: { chain: 1, weapon: 1 } }, rows: [],
  }
  const members = [
    { slot: 'main', key: 'a', name: '甲', chain: 0, skills: [{ id: 'a1', name: '一段' }] },
    { slot: 'sub1', key: 'b', name: '乙', chain: 1, skills: [] },
  ]
  let simulations = 0
  const simulateAxisFn = variant => {
    simulations++
    const chain = variant.loadout.a.chain
    const damage = 100 + chain * 10
    return {
      total: damage, duration: 10, rows: [{ t: 1, chr: 'a', skill: 'a1', direct: damage, hitIndexes: [0] }],
      hits: [{ t: 1, chr: 'a', name: '一段', dmg: damage, rowIdx: 0, type: '普攻', elem: '冷凝' }],
      effectDetails: [],
    }
  }
  const cache = new Map()
  const seen = []
  const progress = []
  const first = await computeChainCompositions(input, members, {
    memberKey: 'a', chains: [3, 0, 3], simulateAxisFn, cache, getLedgerMembers: members,
    onResult: item => seen.push(item.chain), onProgress: value => progress.push(value.completed), yieldFrame: async () => {},
  })
  assert.deepEqual(first.chains, [0, 3])
  assert.equal(simulations, 2)
  assert.deepEqual(seen, [0, 3])
  assert.deepEqual(progress, [1, 2])
  assert.ok(first.results.every(item => item.cached === false))
  // 切归类/口径/角色筛选只读缓存账本，不触发模拟。
  const byActor = chainCompositionView(first.results[1], { dimension: 'actor', timing: summary, timingMode: 'practical', actor: 'a' })
  const byType = chainCompositionView(first.results[1], { dimension: 'type', timing: summary, timingMode: 'ideal', actor: 'all' })
  assert.equal(simulations, 2)
  assert.equal(byActor.distribution.total, 130)
  assert.equal(byType.distribution.total, 130)
  assert.deepEqual(byActor.slices.map(item => item.label), ['甲'])
  // 再次计算同两链全部命中缓存，模拟次数不增加。
  const second = await computeChainCompositions(input, members, { memberKey: 'a', chains: [0, 3], simulateAxisFn, cache, yieldFrame: async () => {} })
  assert.equal(simulations, 2)
  assert.ok(second.results.every(item => item.cached === true))
  // 只新增未算过的链时只多模拟这一条。
  await computeChainCompositions(input, members, { memberKey: 'a', chains: [0, 1, 3], simulateAxisFn, cache, yieldFrame: async () => {} })
  assert.equal(simulations, 3)
  // 取消信号：预取消不模拟；中途取消跳过后续链并抛出 AbortError。
  const pre = new AbortController(); pre.abort()
  await assert.rejects(computeChainCompositions(input, members, { memberKey: 'a', chains: [4, 5], simulateAxisFn, cache, signal: pre.signal }), error => error.name === 'AbortError')
  assert.equal(simulations, 3)
  const mid = new AbortController()
  let calls = 0
  await assert.rejects(computeChainCompositions(input, members, {
    memberKey: 'a', chains: [4, 5], cache: new Map(), signal: mid.signal, yieldFrame: async () => {},
    simulateAxisFn: variant => { calls++; mid.abort(); return simulateAxisFn(variant) },
  }), error => error.name === 'AbortError')
  assert.equal(calls, 1)
})

test('SVG 环形图带引导折线、归属标签和百分比，口径下拉三项齐全且共鸣链界面齐备', async t => {
  const server = await componentServer(t)
  const { default: Donut } = await server.ssrLoadModule('/src/analysis/DamageDonutChart.vue')
  const slices = buildChartSlices([
    { key: 'a', label: '甲', damage: 600, ratio: .6 },
    { key: 'b', label: '乙', damage: 300, ratio: .3 },
    { key: 'c', label: '丙', damage: 100, ratio: .1 },
  ])
  const html = await renderToString(createSSRApp(Donut, { slices, total: 1000, initialWidth: 640, caption: '合计伤害' }))
  assert.match(html, /<svg[^>]+role="img"/)
  assert.equal((html.match(/class="donut-leader"/g) ?? []).length, 3)
  assert.equal((html.match(/data-callout="/g) ?? []).length, 3)
  assert.match(html, /class="callout-label"[^>]*>甲</)
  assert.match(html, /class="callout-percent"[^>]*>60\.0%</)
  assert.match(html, /class="callout-percent"[^>]*>30\.0%</)
  assert.match(html, /polyline points="[\d., ]+"/)
  assert.match(html, /1,000/)

  const { default: Distribution } = await server.ssrLoadModule('/src/analysis/AnalysisDistribution.vue')
  const snapshot = {
    input: { version: 1, team: { main: 'a', sub1: 'b', sub2: null }, loadout: { a: { chain: 0 }, b: { chain: 1 } } },
    result: { rows: [] }, members: [{ slot: 'main', key: 'a', name: '甲', chain: 0 }, { slot: 'sub1', key: 'b', name: '乙', chain: 1 }],
  }
  const distHtml = await renderToString(createSSRApp(Distribution, {
    records, effects: false, snapshot, timing: summary, range: null, actor: 'all',
  }))
  for (const label of ['实战', '理想', '循环']) assert.ok(distHtml.includes(`>${label}<`), label)
  assert.match(distHtml, /data-timing-mode/)
  assert.match(distHtml, /data-chain-composition/)
  assert.equal((distHtml.match(/data-chain-pick="\d"/g) ?? []).length, 7)
  assert.match(distHtml, /计算选中链/)
  assert.match(distHtml, /aria-pressed="true"[^>]*>0</)
  assert.match(distHtml, /polyline points=/)
})

test('共鸣链组件按需自动算当前链，勾选其它链后点计算追加卡片，不重复模拟', async t => {
  const server = await componentServer(t)
  const { default: Chain } = await server.ssrLoadModule('/src/analysis/ChainComposition.vue.test-client.js')
  const input = {
    version: 1, team: { main: 'a', sub1: 'b', sub2: null }, cardChain: { key: 'a', value: 0 },
    loadout: { a: { chain: 0, weapon: 1 }, b: { chain: 1, weapon: 1 } }, rows: [],
  }
  const members = [
    { slot: 'main', key: 'a', name: '甲', chain: 0, skills: [{ id: 'a1', name: '一段' }] },
    { slot: 'sub1', key: 'b', name: '乙', chain: 1, skills: [] },
  ]
  let simulations = 0
  const simulateAxisFn = variant => {
    simulations++
    const chain = variant.loadout.a.chain
    const damage = 100 + chain * 10
    return { total: damage, duration: 10, rows: [{ t: 1, chr: 'a', skill: 'a1', direct: damage, hitIndexes: [0] }],
      hits: [{ t: 1, chr: 'a', name: '一段', dmg: damage, rowIdx: 0, type: '普攻', elem: '冷凝' }], effectDetails: [] }
  }
  const find = mountComponent(t, Chain, {
    snapshot: { input, members, result: { rows: [] } },
    timing: summary, range: null, dimension: 'actor', timingMode: 'ideal', actor: 'all',
    runtime: { simulateAxisFn },
  })
  const waitFor = async (predicate, timeout = 4000) => {
    const started = Date.now()
    while (!predicate()) {
      if (Date.now() - started > timeout) throw new Error('等待共鸣链计算超时')
      await new Promise(resolve => setTimeout(resolve, 10))
      await nextTick()
    }
  }
  const textOf = node => node?.tag === '#text' ? node.text : `${node?.text ?? ''}${(node?.children ?? []).map(textOf).join('')}`
  await waitFor(() => find(node => node.props?.['data-chain-card'] !== undefined))
  assert.equal(simulations, 1, '默认只算当前链一次')
  assert.match(textOf(find(node => node.props?.['data-chain-card'] !== undefined)), /第 0 链/)
  assert.match(textOf(find(node => node.props?.['data-chain-card'] !== undefined)), /100/)
  // 勾选第 2 链后点「计算选中链」：已有第 0 链走缓存，只新增第 2 链模拟。
  find(node => node.props?.['data-chain-pick'] === 2).props.onClick()
  await nextTick()
  find(node => node.tag === 'button' && node.text === '计算选中链').props.onClick()
  await waitFor(() => find(node => node.props?.['data-chain-card'] === 2))
  assert.equal(simulations, 2)
  assert.ok(find(node => node.props?.['data-chain-card'] === 0))
  assert.ok(find(node => node.props?.['data-chain-card'] === 2))
})
