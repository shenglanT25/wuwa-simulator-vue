import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

export function useRotationWindow(rows) {
  const media = matchMedia('(min-width: 1024px)')
  const desktop = ref(media.matches)
  const viewport = ref(null)
  const scrollTop = ref(0)
  const viewportHeight = ref(0)
  const rowHeight = computed(() => desktop.value ? 48 : 108)
  const virtual = computed(() => rows.value.length > 50)

  // 两种视图各用固定行高，保留上下占位以维持完整滚动范围。
  const start = computed(() => virtual.value
    ? Math.max(0, Math.floor(scrollTop.value / rowHeight.value) - 3) : 0)
  const end = computed(() => virtual.value
    ? Math.min(rows.value.length, Math.ceil((scrollTop.value + viewportHeight.value) / rowHeight.value) + 3)
    : rows.value.length)
  const visible = computed(() => rows.value.slice(start.value, end.value))
  const before = computed(() => start.value * rowHeight.value)
  const after = computed(() => (rows.value.length - end.value) * rowHeight.value)

  function measure() {
    scrollTop.value = viewport.value?.scrollTop ?? 0
    viewportHeight.value = viewport.value?.clientHeight ?? 0
  }

  async function changeLayout() {
    if (desktop.value === media.matches) return
    const index = Math.floor(scrollTop.value / rowHeight.value)
    desktop.value = media.matches
    await nextTick()
    if (virtual.value && viewport.value) viewport.value.scrollTop = index * rowHeight.value
    measure()
  }

  let observer
  onMounted(() => {
    media.addEventListener('change', changeLayout)
    window.addEventListener('resize', changeLayout)
    document.addEventListener('visibilitychange', changeLayout)
    observer = new ResizeObserver(() => {
      changeLayout()
      measure()
    })
    observer.observe(viewport.value)
    measure()
  })
  watch([virtual, () => rows.value.length], measure, { flush: 'post' })
  onUnmounted(() => {
    media.removeEventListener('change', changeLayout)
    window.removeEventListener('resize', changeLayout)
    document.removeEventListener('visibilitychange', changeLayout)
    observer?.disconnect()
  })
  return { desktop, viewport, rowHeight, virtual, visible, before, after, measure }
}
