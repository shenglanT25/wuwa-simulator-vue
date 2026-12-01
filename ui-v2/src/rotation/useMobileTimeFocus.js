import { nextTick, onMounted, onUnmounted, ref } from 'vue'

export function useMobileTimeFocus() {
  const keyboardSpace = ref(0)
  let input
  let frame = 0
  let visual

  function schedule() {
    if (!input || frame) return
    frame = requestAnimationFrame(async () => {
      frame = 0
      const field = input
      if (!field || field !== document.activeElement) return
      const layoutHeight = document.documentElement.clientHeight
      keyboardSpace.value = Math.max(0, Math.ceil(layoutHeight - (visual?.height ?? layoutHeight)))
      // 先增加页面滚动余量，让末行也能移到软键盘上方。
      await nextTick()
      if (field !== input || field !== document.activeElement) return
      revealTimeField(field, visual?.offsetTop ?? 0, visual?.height ?? layoutHeight)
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
    visual = window.visualViewport
    visual?.addEventListener('resize', schedule)
    visual?.addEventListener('scroll', schedule)
    window.addEventListener('resize', schedule)
  })
  onUnmounted(() => {
    input = null
    cancelAnimationFrame(frame)
    visual?.removeEventListener('resize', schedule)
    visual?.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
  })
  return { keyboardSpace, focus, blur }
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