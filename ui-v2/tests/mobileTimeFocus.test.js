import assert from 'node:assert/strict'
import test from 'node:test'
import { revealTimeField } from '../src/rotation/useMobileTimeFocus.js'

test('软键盘缩小可视区后，先露出虚拟列表末行，再将正在编辑的输入移到键盘上方', t => {
  const before = globalThis.window
  const calls = []
  globalThis.window = { scrollBy: options => calls.push(options) }
  t.after(() => {
    if (before === undefined) delete globalThis.window
    else globalThis.window = before
  })
  const clip = { scrollTop: 0, getBoundingClientRect: () => ({ top: 200, bottom: 700 }) }
  const field = {
    closest: () => clip,
    getBoundingClientRect: () => ({ top: 704 - clip.scrollTop, bottom: 740 - clip.scrollTop }),
  }
  revealTimeField(field, 40, 350)
  assert.equal(clip.scrollTop, 40)
  assert.deepEqual(calls, [{ top: 467, behavior: 'instant' }])
  calls.length = 0
  revealTimeField(field, 0, 800)
  assert.deepEqual(calls, [], '当前输入已完全可见时不移动页面')
})
