import { nextTick, onMounted, onUnmounted, ref } from 'vue'

export function useMobileTimeFocus() {
  const keyboardSpace = ref(0)
  // 卸载时可能已离开浏览器环境（测试宿主），捕获本场引用。
  const win = globalThis.window
  const doc = globalThis.document
  let input
  let frame = 0
  let visual
  let restingHeight = 0

  function schedule() {
    if (!input) {
      restingHeight = visual?.height ?? doc.documentElement.clientHeight
      return
    }
    if (frame) return
    frame = requestAnimationFrame(async () => {
      frame = 0
      const field = input
      if (!field || field !== doc.activeElement) {
        if (field) blur({ target: field })
        return
      }
      const height = visual?.height ?? doc.documentElement.clientHeight
      keyboardSpace.value = keyboardInset(restingHeight, height, visual?.scale ?? 1)
      if (!keyboardSpace.value) return
      // 先增加页面滚动余量，让末行也能移到软键盘上方。
      await nextTick()
      if (field !== input || field !== doc.activeElement) return
      revealTimeField(field, visual?.offsetTop ?? 0, height)
    })
  }

  function focus(event) {
    if (!event.target.matches('.card-time input')) return
    input = event.target
    schedule()
  }

  function blur(event) {
    if (event.target !== input) return
    input = null
    keyboardSpace.value = 0
  }

  onMounted(() => {
    visual = win.visualViewport
    schedule()
    visual?.addEventListener('resize', schedule)
    visual?.addEventListener('scroll', schedule)
    win.addEventListener('resize', schedule)
  })
  onUnmounted(() => {
    input = null
    globalThis.cancelAnimationFrame?.(frame)
    visual?.removeEventListener('resize', schedule)
    visual?.removeEventListener('scroll', schedule)
    win.removeEventListener('resize', schedule)
  })
  return { keyboardSpace, focus, blur }
}

export function keyboardInset(restingHeight, visibleHeight, scale) {
  // 地址栏的伸缩也会触发 resize，只有明显的视口缩小才按键盘处理。
  const inset = Math.ceil(restingHeight - visibleHeight)
  return scale === 1 && inset >= 80 ? inset : 0
}

export function revealTimeField(field, top, height) {
  const viewport = field.closest('.rotation-viewport.is-virtual')
  const bounds = field.getBoundingClientRect()
  if (viewport) {
    const clip = viewport.getBoundingClientRect()
    if (bounds.bottom > clip.bottom) viewport.scrollTop += bounds.bottom - clip.bottom
    else if (bounds.top < clip.top) viewport.scrollTop -= clip.top - bounds.top
  }
  const { top: fieldTop, bottom } = field.getBoundingClientRect()
  if (fieldTop < top + 8 || bottom > top + height - 8) {
    // 用可视视口而非布局视口计算目标，不重建输入框，也不重新聚焦。
    window.scrollBy({ top: (fieldTop + bottom - height) / 2 - top, behavior: 'instant' })
  }
}