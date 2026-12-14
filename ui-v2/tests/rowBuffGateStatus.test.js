import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { getRowSettings, simulateAxis } from '../src/engine/bridge.js'

const row = (t, chr, skill) => ({ t, chr, skill, mult: null, times: 1, res: 0 })
const candidates = (input, index, result) => Object.values(getRowSettings(input, index, result).buffs).flat()

function fixture() {
  const input = {
    version: 1,
    team: { main: '绯雪', sub1: '穗穗', sub2: null },
    axisInputs: { ssXwFfx: 600, ssXwIv: 6 },
    rows: [
      row(0, '穗穗', 'r1'),
      row(1, '穗穗', '延1'),
      row(2, '绯雪', 'a01'),
      row(8, '绯雪', 'a01'),
      row(14, '绯雪', 'a01'),
      row(20, '绯雪', 'a01'),
      row(26, '绯雪', 'a01'),
    ],
  }
  return { input, result: simulateAxis(input) }
}

test('候选 Buff：未触发且无 trace 时是 inactive，不是红色“角色未享受”', () => {
  const { input, result } = fixture()
  const before = candidates(input, 2, result)
  const sh = before.find(buff => buff.id === 'ss_shanhe_er_dmg')
  assert.ok(sh, '动态规则 Buff 即使本行尚未触发，也必须留在候选区')
  assert.equal(sh.live, false)
  assert.equal(sh.status, 'inactive')
  assert.notEqual(sh.status, 'red')
})

test('候选 Buff：显示真实开窗来源行，窗内命中切为已享受', () => {
  const { input, result } = fixture()
  const before = candidates(input, 2, result).find(buff => buff.id === 'ss_shanhe_er_dmg')
  const inside = candidates(input, 3, result).find(buff => buff.id === 'ss_shanhe_er_dmg')
  assert.equal(before.sourceRowIdx, 1, '来源应是第 2 步穗穗延1（定时翾舞保留触发轴行）')
  assert.match(before.sourceLabel, /第2步/)
  assert.match(before.sourceLabel, /穗穗/)
  assert.equal(inside.sourceRowIdx, 1)
  assert.equal(inside.live, true)
  assert.ok(['skill', 'character'].includes(inside.status), '窗内命中必须显示已享受，而不是 inactive/red')
})

test('候选 Buff：山河水境额外伤害与霜渐层数上限名称可区分', () => {
  const { input, result } = fixture()
  const list = candidates(input, 3, result)
  const dmg = list.find(buff => buff.id === 'ss_shanhe_er_dmg')
  const cap = list.find(buff => buff.id === 'sui_effcap_dyn')
  assert.ok(dmg && cap)
  assert.match(dmg.name, /额外伤害/)
  assert.match(cap.name, /层数上限/)
  assert.notEqual(dmg.name, cap.name)
})

test('BuffStatus/RowBuffOverrides：inactive 文案与来源行渲染接线在位', () => {
  const statusSrc = fs.readFileSync(new URL('../src/rotation/BuffStatus.vue', import.meta.url), 'utf8')
  const rowSrc = fs.readFileSync(new URL('../src/rotation/RowBuffOverrides.vue', import.meta.url), 'utf8')
  assert.match(statusSrc, /inactive:\s*'未触发\/未生效'/)
  assert.match(statusSrc, /\.inactive\s*\{\s*color:\s*var\(--muted\)/)
  assert.match(rowSrc, /buff\.sourceLabel/)
  assert.match(rowSrc, /来源：/)
})
