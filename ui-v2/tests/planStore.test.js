import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { storageKey } from '../src/plans/planFile.js'

function memory() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}

function boot(storage) {
  const team = createTeamStore()
  return { team, workspace: createPlanStore(team, () => storage), rotation: createRotationStore(team) }
}

test('命名、自动保存与恢复保持完整计算快照，方案互不串改', () => {
  const disk = memory()
  const first = boot(disk)
  const { team, workspace, rotation } = first
  workspace.saveAs('  样本 A  ')
  team.changeLoadout('jin', 'chain', 3)
  assert.equal(rotation.appendSkill('jin', 'a1'), true)
  const expected = team.current.value
  assert.equal(expected.input.rows.length, 49)
  assert.notEqual(expected.result.total, createTeamStore().current.value.result.total)
  workspace.rename('配装 A')
  assert.equal(workspace.active.value, '配装 A')
  assert.throws(() => workspace.saveAs('配装 A'), /已存在/)
  const reopened = boot(disk)
  assert.equal(reopened.workspace.active.value, '配装 A')
  assert.deepEqual(reopened.team.current.value, expected)
  reopened.workspace.saveAs('配装 B')
  reopened.team.changeLoadout('jin', 'chain', 0)
  assert.notEqual(reopened.team.current.value.result.total, expected.result.total)
  assert.equal(reopened.workspace.open('配装 A'), true)
  assert.deepEqual(reopened.team.current.value, expected)
  assert.equal(reopened.workspace.selectPreset('plan_zanfei'), true)
  const preset = reopened.team.current.value
  assert.equal(Math.round(preset.result.total), 2288638)
  const draft = boot(disk)
  assert.equal(draft.workspace.active.value, null)
  assert.deepEqual(draft.team.current.value, preset)
  assert.equal(draft.workspace.plans.value.length, 2)
})

test('基准轴卡来源和运行参数可跨独立工作区导出再导入', () => {
  const from = boot(memory())
  const card = new URL('../../_scripts/baseline/rotations/守岸人@c3.json', import.meta.url)
  assert.equal(from.workspace.importFile(readFileSync(card, 'utf8'), '守岸人@c3.json'), true)
  from.workspace.saveAs('守岸人三链')
  assert.equal(from.rotation.appendSkill('shou', from.team.current.value.members[0].skills[0].id), true)
  const expected = from.team.current.value
  const file = from.workspace.exportFile()
  const to = boot(memory())
  to.workspace.saveAs('守岸人三链')
  const previous = to.team.current.value
  assert.equal(to.workspace.importFile(`\uFEFF${file}`, '方案.json'), true)
  assert.equal(to.workspace.source.value, '守岸人@c3.json')
  assert.equal(to.workspace.active.value, '守岸人三链 (2)')
  assert.deepEqual(to.team.current.value, expected)
  assert.throws(() => to.workspace.importFile(file.replace('ww-ui-v2-plan/1', 'ww-ui-v2-plan/2'), '坏档'), /支持/)
  assert.equal(to.workspace.importFile(file.replaceAll('守岸人', '无效角色'), '计算失败.json'), false)
  assert.deepEqual(to.team.current.value, expected)
  assert.equal(to.workspace.active.value, '守岸人三链 (2)')
  assert.equal(to.workspace.open('守岸人三链'), true)
  assert.deepEqual(to.team.current.value, previous)
})

test('坏存档保留原文，存储读取或写入失败后仍可导出', () => {
  const disk = memory()
  disk.setItem(storageKey, '{')
  const broken = boot(disk)
  assert.equal(Math.round(broken.team.current.value.result.total), 1091341)
  assert.match(broken.workspace.status.value, /无法恢复/)
  broken.workspace.saveAs('备份方案')
  assert.equal(disk.getItem(storageKey), '{')
  assert.match(broken.workspace.exportFile(), /备份方案/)

  const team = createTeamStore()
  const blocked = createPlanStore(team, () => { throw new Error('存储不可用') })
  assert.match(blocked.status.value, /无法恢复/)
  const quota = boot({ getItem: () => null, setItem: () => { throw new Error('配额已满') } })
  quota.workspace.saveAs('配额已满')
  // 失败必须可见：文案从「保存失败」改成更具体的「写入失败」，判据仍是"界面上能看到失败原因"。
  assert.match(quota.workspace.status.value, /写入失败/)
  assert.equal(quota.workspace.saveState.value, 'failed')
  assert.match(quota.workspace.exportFile(), /配额已满/)
})
