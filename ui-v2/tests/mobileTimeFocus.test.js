import assert from 'node:assert/strict'
import test from 'node:test'
import { createRenderer, nextTick } from 'vue'
import { revealTimeField, useMobileTimeFocus } from '../src/rotation/useMobileTimeFocus.js'

test('软键盘收起后即使输入框仍聚焦，也清除底栏避让状态', async t => {
  const visual = Object.assign(new EventTarget(), { height: 800, scale: 1, offsetTop: 0 })
  const field = { matches: () => true, closest: () => null, getBoundingClientRect: () => ({ top: 100, bottom: 136 }) }
  const doc = { activeElement: field, documentElement: { clientHeight: 800 } }
  let frame
  const restore = []
  for (const [name, value] of Object.entries({
    document: doc,
    window: Object.assign(new EventTarget(), { visualViewport: visual }),
    requestAnimationFrame: fn => { frame = fn; return 1 },
    cancelAnimationFrame: () => {},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    restore.push(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name])
  }
  let focusState
  const { createApp } = createRenderer({ createComment: () => ({}), insert() {}, remove() {} })
  const app = createApp({ setup() { focusState = useMobileTimeFocus(); return () => null } })
  app.mount({})
  t.after(() => {
    try { app.unmount() } finally { restore.forEach(reset => reset()) }
  })
  focusState.focus({ target: field })
  await frame()
  assert.equal(focusState.keyboardSpace.value, 0, '单独聚焦不隐藏底栏')
  visual.height = 480
  visual.dispatchEvent(new Event('resize'))
  await frame()
  assert.equal(focusState.keyboardSpace.value, 320)
  visual.height = 790
  visual.dispatchEvent(new Event('resize'))
  await frame()
  await nextTick()
  assert.equal(doc.activeElement, field)
  assert.equal(focusState.keyboardSpace.value, 0, '无 blur 事件也恢复底栏')
})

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
