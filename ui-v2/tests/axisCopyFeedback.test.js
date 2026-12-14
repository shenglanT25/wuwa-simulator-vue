import assert from 'node:assert/strict'
import { effectScope } from 'vue'
import test from 'node:test'
import { previewLoopCopy } from '../src/rotation/axisTiming.js'
import { COPY_LOCK_MS, copySuccessMessage, useAxisCopyFeedback } from '../src/rotation/useAxisCopyFeedback.js'

const rows = [
  { t: 0, chr: 'jin', skill: 'a1' },
  { t: 0.4, chr: 'jin', skill: 'a1' },
  { t: 0.8, chr: 'jin', skill: 'a1' },
  { t: 2, chr: 'jin', skill: 'a1' },
]
const timing = { loop: { start: 0, end: 1 }, copies: 3, gap: 0.2 }

test('复制预览与提交使用同一份数、区间和轴末口径', () => {
  const preview = previewLoopCopy(rows, timing)
  assert.equal(preview.valid, true)
  assert.equal(preview.loopStart, 0)
  assert.equal(preview.loopEnd, 1)
  assert.equal(preview.loopRowCount, 3)
  assert.equal(preview.copies, 3)
  assert.equal(preview.addedCopies, 2)
  assert.equal(preview.addedRows, 6)
  assert.equal(preview.appendStart, 2.2)
  assert.equal(preview.appendEnd, 4.2)
  assert.equal(preview.afterEnd, 4.2)
})

test('复制预览对空循环段与非法份数安全拒绝', () => {
  assert.equal(previewLoopCopy(rows, { ...timing, loop: { start: 10, end: 11 } }).valid, false)
  assert.equal(previewLoopCopy(rows, { ...timing, copies: 1 }).valid, false)
  assert.equal(previewLoopCopy(rows, { ...timing, copies: 51 }).valid, false)
  assert.equal(previewLoopCopy(rows, { ...timing, copies: 2.5 }).valid, false)
})

test('成功提示明确份数、新增行数与轴末变化，并提供撤回入口', () => {
  assert.equal(copySuccessMessage({ copies: 3, addedRows: 6, from: 2, to: 3.4 }),
    '已复制 3 份循环段，新增 6 行，轴末 2 → 3.4 秒')
})

test('复制成功后锁定按钮约 1.2 秒并高亮、定位第一新增行', async () => {
  const scope = effectScope()
  const focused = []
  const feedback = scope.run(() => useAxisCopyFeedback(key => focused.push(key)))
  const firstKey = 'new-first'
  assert.equal(feedback.accept({ ok: true, copies: 3, addedRows: 6, from: 2, to: 3.4, firstKey }), true)
  assert.equal(feedback.copying.value, true)
  assert.equal(feedback.highlightedKey.value, firstKey)
  assert.deepEqual(focused, [firstKey])
  assert.equal(feedback.notice.value, '已复制 3 份循环段，新增 6 行，轴末 2 → 3.4 秒')
  await new Promise(resolve => setTimeout(resolve, COPY_LOCK_MS + 80))
  assert.equal(feedback.copying.value, false)
  feedback.clear()
  assert.equal(feedback.notice.value, '')
  assert.equal(feedback.highlightedKey.value, null)
  scope.stop()
})

test('失败结果不显示成功提示、不加锁、不定位', () => {
  const scope = effectScope()
  let focusCount = 0
  const feedback = scope.run(() => useAxisCopyFeedback(() => { focusCount++ }))
  assert.equal(feedback.accept({ ok: false, error: 'bad' }), false)
  assert.equal(feedback.copying.value, false)
  assert.equal(feedback.notice.value, '')
  assert.equal(feedback.highlightedKey.value, null)
  assert.equal(focusCount, 0)
  scope.stop()
})
