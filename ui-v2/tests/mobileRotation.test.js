import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = name => readFileSync(new URL(`../src/rotation/${name}`, import.meta.url), 'utf8')

// 手机端结构契约：改动这些模板/CSS 时若破坏移动端能力，测试直接红。
test('手机轴卡片带可编辑秒数，操作按钮右移', () => {
  const card = read('AxisRowCard.vue')
  assert.match(card, /class="card-edit"/, '卡片应有第二行编辑区')
  assert.match(card, /<AxisTimeInput[^>]*@commit="value => emit\('update', 't', value\)"/,
    '秒数必须能就地编辑并提交到 updateRow')
  const edit = card.slice(card.indexOf('class="card-edit"'))
  assert.ok(edit.indexOf('<details class="card-more"') > edit.indexOf('<AxisTimeInput'), '更多菜单排在时间输入右侧')
  assert.ok(edit.indexOf('card-meta') < edit.indexOf('<details class="card-more"'), '更多位于行尾，给时间输入让位')
  assert.equal((edit.match(/data-action=/g) ?? []).length, 0, '行操作只能出现在更多菜单组件内')
  assert.match(read('AxisRowCard.vue'), /<RowActions/)
})

test('手机能打开行检查器的本行设置，计时输入按模式适配键盘', () => {
  const view = read('RotationView.vue')
  assert.doesNotMatch(view, /v-if="desktop && editContext"/, '本行设置不应只在桌面渲染')
  assert.match(view, /v-if="editContext"/)
  assert.match(view, /<AxisRowCard/, '手机卡片需要独立组件入口')
  assert.match(read('AxisRowCard.vue'), /class="inspect-row card-step"/, '卡片需要明确的行检查器入口')
  assert.match(read('AxisRowCard.vue'), /aria-haspopup="dialog"/)
  const time = read('AxisTimeInput.vue')
  assert.match(time, /countdown \? 'text' : 'decimal'/, '倒计时需要冒号键盘，正计时用数字键盘')
  assert.match(time, /:aria-label="label"/)
  assert.match(time, /:aria-description="hint"/)
  assert.match(time, /第 \$\{props\.step\} 步\$\{props\.countdown \? '剩余时间' : '时间'\}（秒）/)
})

test('手机轴行压缩行高，但给触控目标留出空间', () => {
  const window = read('useRotationWindow.js')
  const mobile = /desktop\.value \? 48 : (\d+)/.exec(window)
  assert.ok(mobile, '行高应区分桌面与手机')
  const height = Number(mobile[1])
  assert.ok(height <= 96, `手机行高应压缩到 96px 以内，当前 ${height}`)
  assert.ok(height >= 72, `手机行高不能低于 72px，当前 ${height}`)
  const css = read('rotation.css')
  assert.match(css, /\.card-time \.axis-field \{[^}]*min-height: 36px/, '秒数输入至少 36px 高')
  assert.match(css, /\.rotation-cards \.row-actions button \{[^}]*min-height: 36px/, '操作按钮至少 36px 高')
})