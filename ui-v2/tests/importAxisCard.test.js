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
      const expected = engine.runAxis(card.rows.map(r => ({ ...r, mult: null, times: 1, res: r.res || 0, note: r.note || '' })))
      assert.equal(result.direct, expected.cum, '直伤')
      assert.equal(result.effect, expected.effTotal || 0, '效应')
      assert.equal(result.total, expected.cum + (expected.effTotal || 0), '总伤')
      const actualHits = result.hits.map(normalize)
      const expectedHits = expected.hits.map(normalize)
      assert.equal(actualHits.length, expectedHits.length)
      for (const [i, hit] of actualHits.entries()) {
        assert.equal(JSON.stringify(hit), JSON.stringify(expectedHits[i]), `命中 ${i + 1}: ${JSON.stringify(hit)} vs ${JSON.stringify(expectedHits[i])}`)
      }
    } catch (error) {
      failures.push(`${card.id} ${error.message.split('\n').filter(Boolean).slice(0, 2).join(' ')}`)
    }
  }
  t.diagnostic(`${files.length} 张轴卡，${hits} 条命中`)
  assert.equal(failures.length, 0, `${failures.length} 张有差异\n${failures.slice(0, 20).join('\n')}`)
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
  assert.equal(Math.round(team.current.value.result.total), 1089427)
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
