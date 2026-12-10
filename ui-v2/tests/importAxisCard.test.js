import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { openEngine } from '../../_scripts/baseline/core.mjs'
import { getCatalog, simulateAxis } from '../src/engine/bridge.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { importAxisCard } from '../src/rotation/importAxisCard.js'

const dir = new URL('../../_scripts/baseline/rotations/', import.meta.url)

test('所有存量轴卡与原版回放对拍', async t => {
  const engine = await openEngine()
  const catalog = getCatalog()
  const names = new Map(catalog.characters.map(({ key, name }) => [key, name]))
  const normalize = ({ chr, t, sid, idx, dmg, mult, type, auto, buffIds }) => ({
    chr: names.get(chr) ?? chr, t, sid, idx, dmg, mult, type, auto, buffIds,
  })
  const failures = []
  let hits = 0
  const files = readdirSync(dir).filter(name => name.endsWith('.json'))
  for (const file of files) {
    const raw = readFileSync(new URL(encodeURIComponent(file), dir), 'utf8')
    const card = JSON.parse(raw)
    try {
      const result = simulateAxis(importAxisCard(raw, catalog))
      hits += result.hits.length
      if (card.plan) {
        const expected = engine.planKpi(card.plan)
        assert.equal(result.total, expected.raw)
        assert.equal(result.hits.length, expected.hits)
        continue
      }
      const live = card.panels.filter(p => p.specFrom === 'echoConfig')
      engine.installPanels(card.panels.filter(p => !live.includes(p)).map(p => p.spec))
      for (const panel of live) engine.useEchoConfig(panel.chr)
      engine.setChain(card.key, card.chain)
      for (const [mate, chain] of Object.entries(card.mateChains ?? {})) engine.setChain(mate, chain)
      const expected = engine.runAxis(card.rows.map(r => ({ ...r, mult: null, times: 1, res: r.res || 0, note: r.note || '' })), {
        ...(card.axisIn ? { axisIn: card.axisIn } : {}),
        // 多怪卡（J-8/J-71）：期望侧同样装填队列，对拍真跑击杀/转火/溢出，而不是两边都忽略 monsters。
        ...(Array.isArray(card.monsters) && card.monsters.length ? { monsters: card.monsters, monMode: card.monMode || 0 } : {}),
      })
      assert.equal(result.direct, expected.cum, '直伤')
      assert.equal(result.effect, expected.effTotal || 0, '效应')
      assert.equal(result.total, expected.cum + (expected.effTotal || 0), '总伤')
      const actualHits = result.hits.map(normalize)
      const expectedHits = expected.hits.map(normalize)
      assert.equal(actualHits.length, expectedHits.length)
      for (const [i, hit] of actualHits.entries()) {
        assert.equal(JSON.stringify(hit), JSON.stringify(expectedHits[i]), `命中 ${i + 1}: ${JSON.stringify(hit)} vs ${JSON.stringify(expectedHits[i])}`)
      }
      if (expected.mon) {
        const view = result.monQueue
        assert.ok(view, '多怪卡必须返回队列终态视图')
        assert.equal(view.idx, expected.mon.idx, '当前目标下标')
        assert.deepEqual(view.queue.map(q => [q.hpMax, q.dead]), expected.mon.queue, '队列血量与死亡')
        assert.deepEqual(view.kills.map(k => [k.t, k.src, k.name]), expected.mon.kills, '击败记录')
        assert.deepEqual(view.switches.map(s => [s.from, s.to, s.t]), expected.mon.switches, '转火记录')
        assert.deepEqual(view.clears.map(c => [c.t, c.stacks]), expected.mon.clears, '转火清层')
      }
    } catch (error) {
      failures.push(`${card.id} ${error.message.split('\n').filter(Boolean).slice(0, 2).join(' ')}`)
    }
  }
  t.diagnostic(`${files.length} 张轴卡，${hits} 条命中`)
  assert.equal(failures.length, 0, `${failures.length} 张有差异\n${failures.slice(0, 20).join('\n')}`)
})

test('机制窗口轴卡保留轴级输入、队友链与第四名诊断参演角色', () => {
  const catalog = getCatalog()
  const dir = new URL('../../_scripts/baseline/rotations/', import.meta.url)
  const read = name => readFileSync(new URL(encodeURIComponent(name), dir), 'utf8')
  const onCard = JSON.parse(read('穗穗.ssYanlanOn@c3.json'))
  const on = importAxisCard(JSON.stringify(onCard), catalog)
  assert.equal(Object.keys(on.team).filter(key => on.team[key]).length, 3)
  assert.equal(Object.keys(on.cardPanels).length, 4)
  assert.equal(on.axisInputs.ssYanlan, 0)
  assert.equal(on.rows.some(row => row.chr === '守岸人'), true)
  const onResult = simulateAxis(on)
  assert.equal(onResult.hits.find(hit => hit.t === 2 && hit.chr === '赞妮').buffIds.includes('ss_yanlan_er_atk'), true)

  const off = importAxisCard(read('穗穗.ssYanlanOff@c3.json'), catalog)
  assert.equal(off.axisInputs.ssYanlan, -1)
  assert.equal(simulateAxis(off).hits.find(hit => hit.t === 2 && hit.chr === '赞妮').buffIds.includes('ss_yanlan_er_atk'), false)

  const coverageCard = JSON.parse(read('丹瑾.evcovLong@c1.json'))
  const coverage = importAxisCard(JSON.stringify(coverageCard), catalog)
  assert.deepEqual(coverage.mateChains, coverageCard.mateChains)
  assert.deepEqual(coverage.axisInputs, coverageCard.axisIn)
})

test('导入替换当前轴，失败保留已导入状态，仍可继续编辑', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const raw = readFileSync(new URL(encodeURIComponent('守岸人@c3.json'), dir), 'utf8')
  assert.equal(team.importCard(`\uFEFF${raw}`), true, team.error.value)
  const imported = team.current.value
  const [member] = imported.members
  assert.equal(imported.members.length, 1)
  assert.equal(member.name, '守岸人')
  assert.equal(member.chain, 3)
  assert.equal(team.importCard(raw.replace('ww-baseline/1', 'ww-baseline/0')), false)
  assert.equal(team.current.value, imported)
  const skill = member.skills.find(entry => entry.type === '普攻').id
  assert.equal(rotation.appendSkill(member.key, skill), true, team.error.value)
  assert.equal(rotation.rows.value.length, imported.input.rows.length + 1)
  assert.equal(rotation.rows.value.at(-1).chr, imported.input.rows.at(-1).chr)
  assert.equal(rotation.edit('delete', rotation.rows.value.at(-1).key), true)
  assert.deepEqual(team.current.value.result, imported.result)
  assert.equal(team.importCard(readFileSync(new URL('plan_jin.json', dir), 'utf8')), true)
  // ★ multiplier-pool-resources（2026-12-10）：卡面随引擎重锁（韶光默认满值）⇒ 1,091,341 → 1,134,033
  // ★ resource-anomaly-consumption（2026-12-11）：韶光 init 50→0 ⇒ 今折守回到 1,091,341（同 bridge.test 归因）
  assert.equal(Math.round(team.current.value.result.total), 1091341)
})

test('角色轴卡精确编辑保留原始角色键与基准面板', () => {
  const team = createTeamStore()
  const rotation = createRotationStore(team)
  const raw = readFileSync(new URL(encodeURIComponent('守岸人@c3.json'), dir), 'utf8')
  assert.equal(team.importCard(raw), true, team.error.value)
  const { input } = team.current.value
  const first = rotation.rows.value[0]
  assert.equal(rotation.updateRow(first.key, 't', first.t + 0.125), true)
  const marker = rotation.insertAfter(first.key, true)
  assert.notEqual(marker, null)
  assert.equal(rotation.sortByTime(), true)
  const next = team.current.value
  assert.deepEqual(next.input.cardPanels, input.cardPanels)
  assert.equal(rotation.rows.value.find(row => row.key === first.key).chr, first.chr)
  assert.equal(rotation.rows.value.find(row => row.key === marker).hitCount, 0)
  assert.deepEqual(next.result, simulateAxis(next.input))
})
