import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer } from './helpers/componentHost.js'
import { getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'

// ★ N3（2026-12-12）：轴行字段（`DATA_AXIS_FIELDS`）是**轴起手值** —— 引擎 `seedAxis` 只读
//   「本角色第一条非事件行」。改前界面每一行都渲染同一份输入框、标题还写「本行起始值」⇒
//   非首行填的值一个字节都不进计算、也没有任何提示。
//   本批把入口收紧到首行 + 非首行给明确警告（旧轴数值原样保留，只不再给新的输入口）。
//   钉三件事：① `fieldsActive/fieldsFirstRow` 与引擎同口径；② 非首行填值确实不进计算（现状钉住）；
//   ③ 非首行不给输入框、警告点名「第 N 步」与本行旧值。
const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })

/** 绯雪 a01 → r01 → r11；`xl` = 雪锈（`initFromAxis.xl`，默认 0~2 链 1 层 / 3 链 3 层）。 */
function snowAxis(extraRows = {}) {
  return {
    version: 1, team: { main: '绯雪', sub1: '千咲', sub2: '守岸人' },
    rows: [
      { t: 0.5, chr: '绯雪', event: 'fieldEnter' }, // 事件行不参与 seedAxis
      row(1, '绯雪', 'a01', extraRows.a01),
      row(5, '绯雪', 'r01', extraRows.r01),
      row(6, '绯雪', 'r11', extraRows.r11),
    ],
  }
}

test('N3 轴起手值只认本角色第一条非事件行（事件行跳过、口径与引擎 seedAxis 相同）', () => {
  const input = snowAxis({ a01: { xl: 3 } })
  const result = simulateAxis(input)
  const first = getRowSettings(input, 1, result)
  assert.equal(first.fieldsActive, true, '第 2 步是绯雪的第一条非事件行')
  assert.equal(first.fieldsFirstRow, 2)
  assert.ok(first.fields.some(field => field.row === 'xl'), '雪锈仍是声明字段')
  assert.equal(first.fieldsEffective.xl, 3, '生效值 = 首行（本行）的轴起手值')
  // 生效值表只带「首行填了值」的键（bridge 走 JSON 往返，空值键会被丢掉）
  assert.deepEqual(Object.keys(first.fieldsEffective), ['xl'])
  for (const index of [2, 3]) {
    const settings = getRowSettings(input, index, result)
    assert.equal(settings.fieldsActive, false, `第 ${index + 1} 步不是首行`)
    assert.equal(settings.fieldsFirstRow, 2, '生效行号仍指向第 2 步')
  }
})

test('N3 非首行填的轴起手值不进计算（现状钉住），首行填值才会动数字', () => {
  const first = simulateAxis(snowAxis({ a01: { xl: 3 } }))
  const second = simulateAxis(snowAxis({ r01: { xl: 3 } }))
  const none = simulateAxis(snowAxis())
  assert.equal(second.total, none.total, '填在第 3 步（非首行）「一字节都不进计算」')
  assert.notEqual(first.total, none.total, '填在首行必须真的动数字（否则这条断言没有牙齿）')
  // 界面拿到的「生效值」是首行那份：本行（第 3 步）自己填的 3 不在其中
  const declared = getRowSettings(snowAxis({ r01: { xl: 3 } }), 2, second)
  assert.equal(declared.fieldsActive, false)
  assert.equal(declared.fieldsEffective.xl, undefined, '生效值来自首行（空），不是本行的 3')
  // 旧轴兼容：非首行的旧值原样留在行上，保存行设置时不会被抹掉
  const card = snowAxis({ r01: { xl: 3 } })
  assert.equal(card.rows[2].xl, 3)
  assert.equal(parseRowOverrides(card, 2, {}).xl, 3, '未提交 fields 时旧值保留')
})

test('N3 行检查器：首行渲染轴起手值输入，非首行只给警告并点名本行旧值', async t => {
  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const fields = [{ key: '雪锈', row: 'xl', label: '雪锈', type: 'int', min: 0, max: 3, def: 3, note: '上限 3 层' }]
  const base = {
    mult: 50, resource: { label: '资源' }, conditionKeys: [], buffs: {}, states: {},
    preUsable: false, spendUsable: false,
  }
  const render = (rowData, settings) => renderToString(createSSRApp(Form, {
    row: rowData, settings: { ...base, fields, ...settings }, apply: () => '', saveResources: () => ({ count: 0 }),
  }))
  const active = await render({ skill: 'a01', res: 0, cond: {}, xl: 3 }, { fieldsActive: true, fieldsFirstRow: 2 })
  assert.match(active, /data-axis-fields-active/)
  assert.match(active, /"xl"|axf_xl|雪锈/, '首行要有雪锈输入')
  assert.equal((active.match(/<input[^>]*value="3"/g) ?? []).length >= 1, true, '首行回显轴行旧值')
  assert.equal(active.includes('data-axis-fields-inactive'), false)

  const off = await render({ skill: 'r01', res: 0, cond: {}, xl: 3 }, { fieldsActive: false, fieldsFirstRow: 2 })
  assert.match(off, /data-axis-fields-inactive/)
  assert.match(off, /第 2 步/, '警告点名生效的那一行')
  assert.match(off, /不会进计算/)
  assert.match(off, /data-axis-fields-stale/)
  assert.match(off, /雪锈 3/, '本行旧值被点名（不许静默无效）')
  assert.equal((off.match(/<input[^>]*value="3"/g) ?? []).length, 0, '非首行不再给这个字段的输入框')

  // 旧卡常有「整列同值」：与首行生效值相同的冗余值不点名（只留「只在第 N 步生效」的基础提示）。
  const same = await render({ skill: 'r01', res: 0, cond: {}, xl: 3 },
    { fieldsActive: false, fieldsFirstRow: 1, fieldsEffective: { xl: 3 } })
  assert.match(same, /data-axis-fields-inactive/)
  assert.equal(same.includes('data-axis-fields-stale'), false, '与首行同值时不点名旧值')
})
