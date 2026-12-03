import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

// 展示列表混排手动轴行与只读的自动派生小行，各自有固定高度。
function lowerBound(list, value) {
  let low = 0
  let high = list.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (list[mid] < value) low = mid + 1
    else high = mid
  }
  return low
}

export function useRotationWindow(items) {
  const media = matchMedia('(min-width: 1024px)')
  // 卸载时可能已离开浏览器环境（测试宿主），捕获本场引用以免清理阶段取不到全局。
  const win = globalThis.window
  const doc = globalThis.document
  const desktop = ref(media.matches)
  const viewport = ref(null)
  const scrollTop = ref(0)
  const viewportHeight = ref(0)
  const rowHeight = computed(() => desktop.value ? 48 : 84)
  const followHeight = computed(() => desktop.value ? 30 : 44)
  const virtual = computed(() => items.value.length > 50)

  const metrics = computed(() => {
    const offsets = new Array(items.value.length)
    let total = 0
    for (const [index, item] of items.value.entries()) {
      offsets[index] = total
      total += item.kind === 'followUp' ? followHeight.value : rowHeight.value
    }
    return { offsets, total }
  })

  // 只挂载视口附近的行，上下留占位维持完整滚动范围。
  const start = computed(() => virtual.value
    ? Math.max(0, lowerBound(metrics.value.offsets, scrollTop.value) - 3) : 0)
  const end = computed(() => virtual.value
    ? Math.min(items.value.length, lowerBound(metrics.value.offsets, scrollTop.value + viewportHeight.value) + 4)
    : items.value.length)
  const visible = computed(() => items.value.slice(start.value, end.value))
  const before = computed(() => start.value ? metrics.value.offsets[start.value] : 0)
  const after = computed(() => start.value || end.value < items.value.length
    ? metrics.value.total - (end.value < items.value.length ? metrics.value.offsets[end.value] : metrics.value.total) : 0)

  function measure() {
    scrollTop.value = viewport.value?.scrollTop ?? 0
    viewportHeight.value = viewport.value?.clientHeight ?? 0
  }

  const offsetOf = index => metrics.value.offsets[index] ?? 0

  async function changeLayout() {
    if (desktop.value === media.matches) return
    const index = Math.max(0, lowerBound(metrics.value.offsets, scrollTop.value) - 1)
    desktop.value = media.matches
    await nextTick()
    if (virtual.value && viewport.value) viewport.value.scrollTop = offsetOf(index)
    measure()
  }

  let observer
  onMounted(() => {
    media.addEventListener('change', changeLayout)
    win.addEventListener('resize', changeLayout)
    doc.addEventListener('visibilitychange', changeLayout)
    observer = new ResizeObserver(() => {
      changeLayout()
      measure()
    })
    observer.observe(viewport.value)
    measure()
  })
  watch([virtual, () => items.value.length], measure, { flush: 'post' })
  onUnmounted(() => {
    media.removeEventListener('change', changeLayout)
    win.removeEventListener('resize', changeLayout)
    doc.removeEventListener('visibilitychange', changeLayout)
    observer?.disconnect()
  })
  return { desktop, viewport, rowHeight, followHeight, virtual, visible, before, after, measure, offsetOf }
}