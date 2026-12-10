import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { getCatalog } from '../src/engine/bridge.js'
import { importAxisCard } from '../src/rotation/importAxisCard.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { normalizePlanSnapshot, readWorkspace, storageKey } from '../src/plans/planFile.js'

const cardUrl = new URL('../../_scripts/baseline/rotations/绯雪@c0.json', import.meta.url)

test('轴卡导入复用资源覆盖校验：负数拒绝且不落盘，合法值按声明夹取', () => {
  const card = JSON.parse(readFileSync(cardUrl, 'utf8'))
  card.rows[0].resourceStateOverrides = { before: { 雪锈: -2 } }
  const badRaw = JSON.stringify(card)
  assert.throws(() => importAxisCard(badRaw, getCatalog()), /非负有限数值/)

  const disk = new Map()
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) }
  const team = createTeamStore()
  assert.equal(team.selectPreset('plan_zanfei'), true, team.error.value)
  const plans = createPlanStore(team, () => storage)
  plans.saveAs('导入前')
  const beforeState = team.current.value
  const beforeDisk = disk.get(storageKey)
  assert.equal(team.importCard(badRaw), false)
  assert.match(team.error.value, /非负有限数值/)
  assert.equal(team.current.value, beforeState)
  assert.equal(disk.get(storageKey), beforeDisk, '坏轴卡不得触发工作区落盘')

  card.rows[0].resourceStateOverrides = { before: { 雪锈: 9 } }
  const imported = importAxisCard(JSON.stringify(card), getCatalog())
  assert.deepEqual(imported.rows[0].resourceStateOverrides, { before: { 雪锈: 3 } })
})

test('方案/工作区导入复用同一校验：负数拒绝且保留原存档字节', () => {
  const input = {
    version: 1,
    rows: [{ t: 0, chr: '绯雪', skill: 'r01', resourceStateOverrides: { before: { 雪锈: -1 } } }],
  }
  assert.throws(() => normalizePlanSnapshot({ input, source: null }), /非负有限数值/)
  const badWorkspace = JSON.stringify({ version: 1, active: null,
    plans: [{ name: '坏方案', input, source: null }], draft: { input, source: null } })
  assert.throws(() => readWorkspace(badWorkspace), /非负有限数值/)

  const disk = new Map([[storageKey, badWorkspace]])
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) }
  const plans = createPlanStore(createTeamStore(), () => storage)
  assert.equal(plans.saveState.value, 'failed')
  assert.equal(disk.get(storageKey), badWorkspace, '损坏工作区不得被空存档覆盖')

  const valid = normalizePlanSnapshot({ input: {
    version: 1,
    rows: [{ t: 0, chr: '绯雪', skill: 'r01', resourceStateOverrides: { before: { 雪锈: 9 } } }],
  }, source: null })
  assert.deepEqual(valid.input.rows[0].resourceStateOverrides, { before: { 雪锈: 3 } })
})
