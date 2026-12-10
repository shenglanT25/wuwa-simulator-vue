import assert from 'node:assert/strict'
import test from 'node:test'
import { getRowSettings, simulateAxis } from '../src/engine/bridge.js'

const row = (t, chr, skill) => ({ t, chr, skill, mult: null, times: 1, res: 0 })
const event = (t, chr, kind, extra) => ({ t, chr, event: kind, ...extra })
const candidateIds = (input, index, result) => Object.values(getRowSettings(input, index, result).buffs).flat().map(buff => buff.id)

test('Buff 候选按轴行时刻的模态过滤：洛瑟菈霜渐/声骸成对', () => {
  const input = {
    version: 1, team: { main: '洛瑟菈', sub1: '绯雪', sub2: '穗穗' },
    rows: [
      row(0.5, '洛瑟菈', 'e21'),
      event(1, '洛瑟菈', 'modeSwitch', { mode: '声骸' }),
      row(2, '洛瑟菈', 'e21'),
    ],
  }
  const result = simulateAxis(input)
  const before = candidateIds(input, 0, result)
  const after = candidateIds(input, 2, result)
  assert.ok(before.includes('ls_gy_res'), '霜渐行必须给出冷凝抗性候选')
  assert.ok(before.includes('ls_yy_gndeep'), '霜渐行必须给出霜渐加深候选')
  assert.equal(before.includes('ls_gy_skl'), false, '霜渐行不得给出声骸专属候选')
  assert.ok(after.includes('ls_gy_skl'), '声骸行必须给出声骸技能伤害候选')
  assert.equal(after.includes('ls_gy_res'), false, '声骸行不得给出霜渐专属抗性候选')
  assert.equal(after.includes('ls_yy_gndeep'), false, '声骸行不得给出霜渐专属加深候选')
  const applied = result.hits.filter(hit => hit.rowIdx === 2).flatMap(hit => hit.detail?.appliedBuffIds ?? [])
  assert.ok(applied.includes('ls_gy_skl'), '候选必须与引擎实际生效窗口同口径')
})
