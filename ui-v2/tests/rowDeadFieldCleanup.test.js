import assert from 'node:assert/strict'
import test from 'node:test'
import { defineComponent, h } from 'vue'
import { rowStatusBadges } from '../src/rotation/axisRowBadges.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'

// ★ suisui-outro-ui-cleanup（2026-12-12）：**无读者的存量「前置」必须看得见、清得掉**。
//   病根（只读排查结论）：`parseRowOverrides` 以 `{ ...旧行 }` 为底，行上残留的 `pre` 永远不会被覆盖掉；
//   而「前置」输入框按 `preUsable` 隐藏（穗穗 0 条 `on:"manual"` 规则）⇒ 用户在界面上**看不到也删不掉**，
//   状态列却一直显示「手改」（实证：用户轴「01绯洛穗-冒烟」第 18 步 `pre:600/flag:true`）。
//   本文件守三件事：① 死字段被识别并可一键清除；② 清除**不动任何数值**（伤害 / 翾舞次数逐位相同）；
//   ③ 有读者的「前置」与其它字段一律 fail-closed 拒绝（不许借这条通道静默改数值）。

// 穗穗：r1 开【山河水境】30 秒 → e11 进濯雨时 → 两次 z1 把【芳菲信】顶到 507.64（≥400 档）
// → 延1 消耗并派生 2 次【翾舞】→ 洛瑟菈切人（穗穗不在场，翾舞才走）。
// 行上故意留 `pre: 600 / flag: true` —— 与用户轴上那份存档同形。
const suisuiAxis = () => ({
  version: 1,
  team: { main: '绯雪', sub1: '洛瑟菈', sub2: '穗穗' },
  rows: [
    { t: 0.5, chr: '穗穗', skill: 'r1', mult: null, times: 1, res: 0 },
    { t: 1.0, chr: '穗穗', skill: 'e11', mult: null, times: 1, res: 0 },
    { t: 1.6, chr: '穗穗', skill: 'z1', mult: null, times: 1, res: 0 },
    { t: 2.0, chr: '穗穗', skill: 'z1', mult: null, times: 1, res: 0 },
    { t: 2.5, chr: '穗穗', skill: '延1', mult: null, times: 1, res: 0, pre: 600, flag: true },
    { t: 3.0, chr: '洛瑟菈', skill: 'a01', mult: null, times: 1, res: 0 },
  ],
})

const xwHits = result => result.hits.filter(hit => hit.code === 'xw1').map(hit => hit.t)

test('穗穗延奏的无读者「前置」可清：徽章去掉，伤害与翾舞次数逐位不变', t => {
  const team = createTeamStore()
  assert.ok(team.restoreInput(suisuiAxis()), team.error.value)
  const rotation = createRotationStore(team)
  const row = rotation.rows.value.find(entry => entry.skill === '延1')
  const index = row.rowIndex
  const settings = () => rotation.inspectSettings(index).settings

  // ① 病状：行上存着 pre=600，引擎不读（preUsable=false），徽章「手改」由 pre + flag 一起触发。
  assert.equal(settings().preUsable, false)
  assert.deepEqual(settings().deadFields.map(field => [field.key, field.value]), [['pre', 600]])
  assert.deepEqual(rowStatusBadges(row), ['手改'])

  const before = team.current.value.result
  const beforeTotal = before.total
  const beforeXw = xwHits(before)
  assert.equal(before.total, beforeTotal)
  assert.equal(beforeXw.length, 2, '【芳菲信】507.64 ⇒ ≥400 档 = 2 次【翾舞】')
  t.diagnostic(`原行：总伤 ${beforeTotal}，翾舞 ${beforeXw.join(' / ')} 秒，徽章 ${rowStatusBadges(row).join('+')}`)

  // ② 清除死字段：只清 pre —— flag（满足）有通用读者（视为有同奏 / needFlag 门），不动。
  assert.equal(rotation.applyRowOverrides(row.key, { __clear: ['pre'] }), '')
  const cleared = rotation.rows.value[index]
  assert.equal(Object.hasOwn(cleared, 'pre'), false)
  assert.equal(cleared.flag, true)
  assert.deepEqual(settings().deadFields, [])
  assert.deepEqual(rowStatusBadges(cleared), ['手改'], '只剩「满足」这一项仍在徽章里')
  assert.equal(team.current.value.result.total, beforeTotal)
  assert.deepEqual(xwHits(team.current.value.result), beforeXw)

  // ③ 再取消「满足」⇒ 徽章全清；数值仍逐位不变（这两列都不是计算输入）。
  assert.equal(rotation.applyRowOverrides(cleared.key, { flag: false }), '')
  assert.deepEqual(rowStatusBadges(rotation.rows.value[index]), [])
  assert.equal(team.current.value.result.total, beforeTotal)
  assert.deepEqual(team.current.value.result.hits.map(hit => hit.dmg), before.hits.map(hit => hit.dmg))
  assert.deepEqual(xwHits(team.current.value.result), beforeXw)
})

test('有读者的「前置」拒绝清除，其它字段与非法入参一律 fail-closed', t => {
  const team = createTeamStore()
  assert.ok(team.restoreInput(suisuiAxis()), team.error.value)
  const rotation = createRotationStore(team)
  const row = rotation.rows.value.find(entry => entry.skill === '延1')
  const snapshot = team.current.value

  for (const [draft, pattern] of [
    [{ __clear: ['mult'] }, /只能清除/],
    [{ __clear: [] }, /只能清除/],
    [{ __clear: 'pre' }, /只能清除/],
  ]) {
    assert.match(rotation.applyRowOverrides(row.key, draft), pattern, JSON.stringify(draft))
    assert.equal(team.current.value, snapshot, '被拒时不得改动方案')
  }
  assert.equal(rotation.rows.value[row.rowIndex].pre, 600)

  // 莫宁 z21 的「前置」有 `on:"manual"` 读者（质能点数顶满）⇒ 清它就会静默改数值，必须拒绝。
  const mo = createTeamStore()
  assert.ok(mo.restoreInput({
    version: 1, team: { main: '莫宁', sub1: null, sub2: null },
    rows: [{ t: 0.5, chr: '莫宁', skill: 'z21', mult: null, times: 1, res: 0, pre: 100 }],
  }), mo.error.value)
  const moRotation = createRotationStore(mo)
  const moRow = moRotation.rows.value[0]
  assert.equal(moRotation.inspectSettings(0).settings.preUsable, true)
  assert.deepEqual(moRotation.inspectSettings(0).settings.deadFields, [])
  assert.match(moRotation.applyRowOverrides(moRow.key, { __clear: ['pre'] }), /被数据规则读取/)
  assert.equal(moRotation.rows.value[0].pre, 100)
})

test('行检查器渲染「清除」入口与「满足」有读者说明，点击派发 __clear 而不是写 draft', async t => {
  const team = createTeamStore()
  assert.ok(team.restoreInput(suisuiAxis()), team.error.value)
  const rotation = createRotationStore(team)
  const row = rotation.rows.value.find(entry => entry.skill === '延1')
  const { row: sourceRow, settings } = rotation.inspectSettings(row.rowIndex)
  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const calls = []
  const Host = defineComponent({
    setup: () => () => h(Form, {
      row: sourceRow, settings, apply: draft => { calls.push(draft); return '' },
      saveResources: () => ({ count: 0 }), resourceRules: {}, applyResourceRules: () => '',
      zoneLabels: {}, onLocateRow: () => {},
    }),
  })
  const find = mountComponent(t, Host, {})
  const notice = find(node => node.props['data-dead-fields'] !== undefined)
  assert.ok(notice, '死字段提示必须渲染')
  assert.ok(notice.children.some(child => String(child.text).includes('不改变任何数值')))
  assert.ok(find(node => node.props['data-flag-reader-note'] !== undefined), '「满足」有读者的说明必须渲染')
  assert.equal(find(node => node.props['data-pre-hidden'] !== undefined) != null, true)
  find(node => node.props['data-clear-dead-fields'] !== undefined).props.onClick()
  assert.deepEqual(calls, [{ __clear: ['pre'] }])
})
