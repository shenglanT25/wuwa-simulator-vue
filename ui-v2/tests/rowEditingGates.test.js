import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick, createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { getCatalog, getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { resourceKindLabel } from '../src/rotation/resourceFlow.js'

// ★ resource-buff-editing（2026-12-10）：数据 / UI 一致性自动闸（审计 I11 / I12 / F2 / F3 / F8 / F5）。
//   这一组是「防止下次再靠翻轴才发现」的那道闸：字段在不在、死输入会不会再冒出来、条件提示还写着不写。

const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })
const axis = (chr, extra = {}) => ({ version: 1, team: { main: chr, sub1: '千咲', sub2: '守岸人' }, rows: [row(1, chr, extra.skill ?? 'a01', extra.row)] })

test('catalog 必含穗穗芳菲信/间隔两项（防「字段从 catalog 掉队」）', () => {
  const catalog = getCatalog()
  const keys = Object.keys(catalog.axisInputs)
  assert.ok(keys.length >= 20)
  const ffx = catalog.axisInputs.find(field => field.key === 'ssXwFfx')
  const iv = catalog.axisInputs.find(field => field.key === 'ssXwIv')
  assert.ok(ffx && iv, 'ssXwFfx / ssXwIv 必须在 catalog.axisInputs 里')
  // ★ critical-resource-fix（2026-12-10）：默认从 0 改 **-1 = 读真实【芳菲信】**（0 = 显式不消耗、>0 = 显式覆盖）
  assert.equal(Number(ffx.def), -1, '覆盖项默认 -1 = 读真实芳菲信')
  assert.equal(Number(iv.def), 6, '间隔默认 6 秒')
  assert.equal(ffx.type, 'number')
})

test('绯雪【雪锈】与漂泊者-湮灭【暗涌】都有行级手填入口（审计 I11 修到 0 违反）', () => {
  // 绯雪：字段来自 DATA_AXIS_FIELDS["绯雪"]，上限与 res.max 同源（3）
  const snow = axis('绯雪', { skill: 'r11', row: { xl: 2 } })
  const snowSettings = getRowSettings(snow, 0, simulateAxis(snow))
  const snowField = snowSettings.fields.find(field => field.key === '雪锈')
  assert.ok(snowField, '绯雪必须有雪锈行字段')
  assert.equal(snowField.row, 'xl')
  assert.equal(Number(snowField.max), 3)
  // ★ default-full-resources（2026-12-10）：雪锈 def 0 → 3（默认满值；0~2 链由 init 表达式给 1 层）
  assert.equal(Number(snowField.def), 3)
  // 手填 → 引擎初值（2 层 ⇒ effectdeep 30%；**显式 0** ⇒ 没有细雪 buff）
  const result = simulateAxis(snow)
  const deep = result.buffWindowHistory.find(window => window.id === 'bx_sf_deep')
  assert.match(deep.name, /30%/)
  const zero = simulateAxis(axis('绯雪', { skill: 'r11', row: { xl: 0 } }))
  assert.equal(zero.buffWindowHistory.some(window => window.id === 'bx_sf_deep'), false)
  // 漂泊者-湮灭：initFromAxis 早就声明了 anyong，本批补上 UI 入口（C5 追加段开门）
  const rover = { version: 1, team: { main: '漂泊者-湮灭', sub1: '千咲', sub2: '守岸人' },
    loadout: { '漂泊者-湮灭': { chain: 5 } }, rows: [row(1, '漂泊者-湮灭', 'a10', { anyong: 1 })] }
  const roverSettings = getRowSettings(rover, 0, simulateAxis(rover))
  const anyong = roverSettings.fields.find(field => field.key === 'anyong')
  assert.ok(anyong, '漂泊者-湮灭必须有暗涌行字段')
  assert.equal(anyong.row, 'anyong')
  assert.equal(Number(anyong.max), 1)
  const opened = simulateAxis(rover)
  // ★ default-full-resources（2026-12-10）：暗涌默认满值 1 ⇒ 「关门」那一臂必须显式填 0（否则两者都开门）
  const closed = simulateAxis({ ...rover, rows: [row(1, '漂泊者-湮灭', 'a10', { anyong: 0 })] })
  assert.equal(opened.hits.length, 2, '暗涌开门 ⇒ C5 追加一段')
  assert.equal(closed.hits.length, 1)
  assert.ok(opened.total > closed.total)
})

test('前置/消耗：真实数据上只有真读者才开门（I12 的可落地部分）', () => {
  const settingsOf = (chr, skill, extra = {}) => {
    const input = { version: 1, team: { main: chr, sub1: '千咲', sub2: '守岸人' }, rows: [row(1, chr, skill, extra.row)], ...(extra.input ?? {}) }
    return getRowSettings(input, 0, simulateAxis(input))
  }
  // 赞妮 z13：`on:"manual"`（顶焰光）＋ 规则 `if` 读 spend ⇒ 两个输入都是真读者
  const zani = settingsOf('赞妮', 'z13')
  assert.equal(zani.preUsable, true)
  assert.equal(zani.spendUsable, true)
  // 赞妮的其它技能：spend 只被 z11/z12/z13 三条规则读 ⇒ a01 不开
  assert.equal(settingsOf('赞妮', 'a01').spendUsable, false)
  // 千咲 a11：既没有 manual 规则也没有 spend 读者 ⇒ 两个都不渲染
  const qianxiao = settingsOf('千咲', 'a11')
  assert.equal(qianxiao.preUsable, false)
  assert.equal(qianxiao.spendUsable, false)
  // 丹瑾 z11：没有 manual 规则（C4 走资源列门槛）⇒ 前置不渲染
  assert.equal(settingsOf('丹瑾', 'z11').preUsable, false)
  // 达妮娅 a11：manual 规则 `when.skills:["a11","a12","a13","a14"]` 命中 ⇒ 前置渲染
  assert.equal(settingsOf('达妮娅', 'a11').preUsable, true)
  assert.equal(settingsOf('达妮娅', 'r21').preUsable, false)
})

test('前置/消耗：只有引擎真读时才渲染（死输入不再长得像资源编辑）', async t => {
  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const base = { mult: 50, resource: { label: '资源' }, fields: [], conditionKeys: [], buffs: {}, states: {} }
  const render = settings => renderToString(createSSRApp(Form, {
    row: { skill: 'a01', res: 0, cond: {} }, settings: { ...base, ...settings }, apply: () => '', saveResources: () => ({ count: 0 }),
  }))
  const dead = await render({ preUsable: false, spendUsable: false })
  assert.equal(dead.includes('placeholder="自动"'), false, 'spendUsable=false 时不许渲染「消耗」')
  assert.match(dead, /data-pre-hidden/, 'preUsable=false 时前置换成一行说明')
  assert.equal(/前置 · /.test(dead), false)
  const live = await render({ preUsable: true, spendUsable: true })
  assert.match(live, /placeholder="自动"/)
  assert.match(live, /前置/)
  assert.equal(live.includes('data-pre-hidden'), false)
  // 资源列标签按语义分开：进倍率 / 规则读层数 / 门槛 / 自动累积
  const gate = await render({ resource: { label: '彤华', kind: 'gate' } })
  assert.match(gate, /data-res-kind>门槛（只开门）/)
  const mult = await render({ resource: { label: '锻雪·归刃', kind: 'mult' } })
  assert.match(mult, /data-res-kind>进倍率/)
  const auto = await render({})
  assert.match(auto, /data-res-kind>自动累积/)
  assert.equal(resourceKindLabel('layers'), '规则读层数')
})

test('条件区：固定提示「不会写入资源层数」+ 已废弃术语显式标注', async t => {
  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const html = await renderToString(createSSRApp(Form, {
    row: { skill: 'r11', res: 0, cond: { 雪锈: 3, 烟岚攻击提升: 1 } },
    settings: { mult: 50, resource: { label: '锻雪·归刃', kind: 'mult' }, fields: [], preUsable: false, spendUsable: false,
      conditionKeys: ['雪锈', '烟岚攻击提升'],
      conditionTerms: { 雪锈: { unit: '层', hint: '雪锈层数' }, 烟岚攻击提升: { unit: '层', _deprecated: true } },
      buffs: {}, states: {} },
    apply: () => '', saveResources: () => ({ count: 0 }),
  }))
  assert.match(html, /data-cond-note/)
  assert.match(html, /条件只决定 Buff 是否生效/)
  assert.match(html, /不会写入资源层数/)
  assert.match(html, /data-cond-chips/)
  assert.match(html, /雪锈 = 3/)
  assert.match(html, /data-cond-deprecated/)
  assert.match(html, /烟岚攻击提升 = 1（已废弃）/)
  assert.doesNotMatch(html, /<option[^>]*value="烟岚攻击提升"/)
})

test('条件结构化编辑写回同一份文本（高级框仍是唯一提交口）', async t => {
  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue.test-client.js')
  const find = mountComponent(t, Form, {
    row: { skill: 'r11', res: 0, cond: {} },
    settings: { mult: 50, resource: { label: '锻雪·归刃', kind: 'mult' }, fields: [], preUsable: false, spendUsable: false,
      conditionKeys: ['雪锈'], conditionTerms: { 雪锈: { unit: '层' } }, buffs: {}, states: {} },
    apply: () => '', saveResources: () => ({ count: 0 }),
  })
  const byText = text => find(node => node.tag === 'button' && node.text === text)
  const select = find(node => node.props['aria-label'] === '条件术语')
  const value = find(node => node.props['aria-label'] === '条件数值')
  select.props.onChange?.({ target: { value: '雪锈' } })
  await nextTick()
  value.props.onInput?.({ target: { value: '3' } })
  await nextTick()
  byText('添加条件')?.props.onClick?.()
  await nextTick()
  const text = find(node => node.props.placeholder === '例如 缚罪标记=1')
  assert.equal(text?.props.value, '雪锈=3')
})

test('穗穗快捷轴级输入：延奏行能就地改芳菲信/间隔，其它行不出现', () => {
  // r1 先展开【山河水境】（xw1 派生要求场地在），延1 消耗芳菲信，最后一行给派生留出时间。
  const suisui = (inputs) => ({
    version: 1, team: { main: '穗穗', sub1: '千咲', sub2: '守岸人' },
    axisInputs: inputs,
    rows: [row(0, '穗穗', 'r1'), row(1, '穗穗', '延1'), row(2, '千咲', 'a11'), row(40, '千咲', 'a12')],
  })
  const input = suisui({ ssXwFfx: 400 })
  const result = simulateAxis(input)
  const outro = getRowSettings(input, 1, result)
  assert.deepEqual(outro.axisQuickInputs.map(field => field.key), ['ssXwFfx', 'ssXwIv'])
  assert.equal(outro.axisQuickInputs.find(field => field.key === 'ssXwFfx').value, 400)
  assert.equal(outro.axisQuickInputs.find(field => field.key === 'ssXwIv').value, 6, '没写 ⇒ 默认 6')
  assert.match(outro.manualHint.note, /芳菲信=0 不派生翾舞/)
  // r1 行只挂「芳菲信」一格（数据表里就是这么声明的）
  assert.deepEqual(getRowSettings(input, 0, result).axisQuickInputs.map(field => field.key), ['ssXwFfx'])
  // 非穗穗行没有快捷框（数据驱动的表里没有它们）
  assert.deepEqual(getRowSettings(input, 2, result).axisQuickInputs, [])
  // 改芳菲信真的改派生次数：0 ⇒ 无翾舞；400 ⇒ 2 次；600 ⇒ 3 次
  const count = value => simulateAxis(suisui({ ssXwFfx: value })).hits.filter(hit => hit.sid === 'xw1').length
  assert.deepEqual([count(0), count(400), count(600)], [0, 2, 3])
})