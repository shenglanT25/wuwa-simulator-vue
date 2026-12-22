import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { getPresetInput, getRowSettings, simulateAxis } from '../src/engine/bridge.js'
import { componentServer } from './helpers/componentHost.js'

const readouts = html => [...html.matchAll(/class="resource-auto-readout"[^>]*>(.*?)<\/small>/g)].map(match => match[1])

test('自动资源提示读取本行账本，区分余额、补足、入账和实际扣除', async t => {
  const server = await componentServer(t)
  const { default: Form } = await server.ssrLoadModule('/src/rotation/RowOverrideForm.vue')
  const render = (row, settings) => renderToString(createSSRApp(Form, { row, settings }))
  const input = getPresetInput('plan_zanfei')
  const result = simulateAxis(input)
  const index = 17
  const row = input.rows[index]
  const settings = getRowSettings(input, index, result)
  assert.equal(row.skill, 'e11')
  assert.deepEqual(readouts(await render(row, settings)), [
    '上次自动结算：释放前余额 100 点 · 手填调整 0 点 · 动作入账 0 点',
    '上次自动结算：实际扣除 50 点',
  ])
  const missing = { ...settings, resourceRecord: undefined }
  assert.deepEqual(readouts(await render(row, missing)), ['暂无自动结算记录', '暂无自动结算记录'])
  const unknown = await render(input.rows[11], getRowSettings(input, 11, result))
  assert.match(unknown, /常规回复量未记录/)
  assert.ok(readouts(unknown).every(text => !text.includes('动作入账')))

  const blazeIndex = input.rows.findIndex(item => item.chr === 'zan' && item.skill === 'z13')
  const blazeRow = input.rows[blazeIndex]
  const blazeSettings = getRowSettings(input, blazeIndex, result)
  const trace = result.hits.find(hit => hit.rowIdx === blazeIndex && hit.blaze)?.blaze
  assert.ok(trace)
  assert.equal(trace.manualBefore, null)
  assert.equal(trace.requestedSpend, null)
  const amount = value => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 }).format(value)
  assert.deepEqual(readouts(await render(blazeRow, blazeSettings)), [
    `上次自动结算：释放前余额（转化前） ${amount(trace.beforeEffects)} 点 · 效应转化入账 ${amount(trace.conversions.reduce((sum, item) => sum + item.gained, 0))} 点 · 动作入账 ${amount(trace.actionGain)} 点 · 六链回补 ${amount(trace.refill)} 点`,
    `上次自动结算：实际扣除 ${amount(trace.spent)} 点`,
  ])
  const manual = { ...blazeSettings, blazeRule: { ...blazeSettings.blazeRule, trace: { ...trace, manualBefore: 1, requestedSpend: 1 } } }
  assert.deepEqual(readouts(await render(blazeRow, manual)), ['暂无自动结算记录', '暂无自动结算记录'])

  const jin = getPresetInput('plan_jin')
  const jinResult = simulateAxis(jin)
  const jinIndex = jin.rows.findIndex(item => item.skill === 'e42')
  const used = jinResult.hits.find(hit => hit.rowIdx === jinIndex)?.shgSpend?.use
  assert.ok(used > 0)
  assert.deepEqual(readouts(await render(jin.rows[jinIndex], getRowSettings(jin, jinIndex, jinResult))), [
    `上次自动结算：本次实际使用 ${amount(used)} 层`,
  ])
})
