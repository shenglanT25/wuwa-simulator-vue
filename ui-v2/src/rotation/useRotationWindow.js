import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'

// 展示列表混排手动轴行与只读的自动派生小行。常量只是初始估算：
// 桌面表格的技能列允许换行、派生小结占第二行，真实行高随窗口宽度与字体变化
// （实测 1024×800 下 38 行是 55.891px、1280×800 下派生行是 48.813px，常量 48 偏小），
// 手机卡片虽然是固定 96px，也按同一通路实测。占位若按常量累计，向上慢滑跨过
// 这些行时上方占位少退一截，可见行整体下退——这就是长轴慢滑跳变。
const ITEM_SELECTOR = '[data-row-key], [data-followup], [data-unknown]'
const HEIGHT_EPSILON = 0.05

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
  const rowHeight = computed(() => desktop.value ? 48 : 96)
  const followHeight = computed(() => desktop.value ? 30 : 44)
  const virtual = computed(() => items.value.length > 50)
  // key → 实测外高。未实测的行仍走常量估算。
  const heights = reactive(new Map())
  const estimate = item => item.kind === 'row' ? rowHeight.value : followHeight.value
  const heightOf = item => heights.get(item.key) ?? estimate(item)

  const metrics = computed(() => {
    const offsets = new Array(items.value.length)
    let total = 0
    for (const [index, item] of items.value.entries()) {
      offsets[index] = total
      // 展示列表里派生小行的 kind 是 auto/attach/unknown（不是 followUp），
      // 只有手动轴行按行高累计；否则占位与真实高度错位，慢滑跨边界时可见行跳变。
      total += heightOf(item)
    }
    return { offsets, total }
  })

  // 只挂载视口附近的行，上下留占位维持完整滚动范围。
  const start = computed(() => virtual.value
    ? Math.max(0, lowerBound(metrics.value.offsets, scrollTop.value) - 3) : 0)
  const end = computed(() => virtual.value
    ? Math.min(items.value.length, lowerBound(metrics.value.offsets, scrollTop.value + viewportHeight.value) + 4)
    : items.value.length)
  // 窗口区间单独缓存：滚动像素未跨过行边界时 visible 保持同一数组引用，
  // 避免每个 scroll 事件都触发整段可见行重渲染（长轴滚动卡顿的主因）。
  const range = computed(() => [start.value, end.value])
  const visible = computed(() => items.value.slice(range.value[0], range.value[1]))
  const before = computed(() => start.value ? metrics.value.offsets[start.value] : 0)
  const after = computed(() => start.value || end.value < items.value.length
    ? metrics.value.total - (end.value < items.value.length ? metrics.value.offsets[end.value] : metrics.value.total) : 0)

  function measure() {
    scrollTop.value = viewport.value?.scrollTop ?? 0
    viewportHeight.value = viewport.value?.clientHeight ?? 0
    measureHeader()
  }

  // 把已挂载行的真实外高并入 metrics。回填发生在渲染后的同一帧微任务里：
  // 新插入的行按真实高度占位，而 before 仍按估算累计，可见行会被顶动
  // （1024px 下每跨一行 7.891px），所以要把锚点行以上的高度差补给 scrollTop。
  // Blink 的 scrollTop 只收整数像素，差值按整像素累加、零头留到下一次，避免每次跨界
  // 被截断而慢慢漂移。
  let stale = true
  let pendingShift = 0
  function syncHeights() {
    const box = viewport.value
    if (!box || !virtual.value) return
    const nodes = box.querySelectorAll?.(ITEM_SELECTOR)
    const shown = visible.value
    if (!nodes?.length || nodes.length !== shown.length) return
    const refresh = stale
    stale = false
    const base = start.value
    const anchor = Math.max(0, lowerBound(metrics.value.offsets, scrollTop.value) - 1)
    let shift = 0
    for (const [index, node] of nodes.entries()) {
      const item = shown[index]
      const known = heights.get(item.key)
      if (!refresh && known != null) continue
      const height = node.getBoundingClientRect?.().height ?? 0
      if (!(height > 0)) continue
      if (known != null && Math.abs(known - height) < HEIGHT_EPSILON) continue
      heights.set(item.key, height)
      if (base + index < anchor) shift += height - (known ?? estimate(item))
    }
    if (Math.abs(shift) > 0.01) {
      const target = box.scrollTop + shift + pendingShift
      box.scrollTop = target
      // 整数像素环境（DPR 1 的 Blink）只吃整数 scrollTop：先试精确值，被截断就取最近整数，
      // 没被接受的零头留到下一次，避免逐次截断越滑越偏。
      if (Math.abs(box.scrollTop - target) > 0.01) box.scrollTop = Math.round(target)
      pendingShift = target - box.scrollTop
      scrollTop.value = box.scrollTop
    }
  }

  // 滚动事件按帧合并：一帧内多次 scroll 只读一次几何，减少响应式刷新。
  let frame = 0
  function queueMeasure() {
    if (!globalThis.requestAnimationFrame) return measure()
    if (frame) return
    frame = globalThis.requestAnimationFrame(() => { frame = 0; measure() })
  }

  const offsetOf = index => metrics.value.offsets[index] ?? 0

  // 表格有 <thead>，而 Buff 泳道是表格的兄弟节点、从表格顶部（含表头）起画。
  // 不补这个高度，所有竖线都会整体上移一个表头（实测 36.08px）。
  const headerHeight = ref(0)
  function measureHeader() {
    const head = viewport.value?.querySelector?.('.rotation-table thead')
    const height = head?.getBoundingClientRect?.().height ?? 0
    if (Math.abs(height - headerHeight.value) > 0.01) headerHeight.value = height
  }

  // Buff 泳道需要把“结束秒数”映射到展示列表像素。先按时间找到上方/下方节点，
  // 再在两者实测偏移间插值；超过末行时钳制到完整滚动高度。
  const offsetAtTime = time => {
    const target = Number(time)
    if (!Number.isFinite(target) || !items.value.length) return 0
    if (target <= items.value[0].t) return 0
    const lastIndex = items.value.length - 1
    if (target >= items.value[lastIndex].t) return metrics.value.total
    let low = 0
    let high = items.value.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (items.value[mid].t < target) low = mid + 1
      else high = mid
    }
    const nextIndex = Math.max(1, low)
    const previous = items.value[nextIndex - 1]
    const next = items.value[nextIndex]
    const span = next.t - previous.t
    if (!(span > 0)) return metrics.value.offsets[nextIndex]
    const ratio = (target - previous.t) / span
    return metrics.value.offsets[nextIndex - 1]
      + (metrics.value.offsets[nextIndex] - metrics.value.offsets[nextIndex - 1]) * ratio
  }

  async function changeLayout() {
    if (desktop.value === media.matches) return
    const index = Math.max(0, lowerBound(metrics.value.offsets, scrollTop.value) - 1)
    desktop.value = media.matches
    // 卡片与表格是两套 DOM 与行高，换布局后全部重新实测。
    heights.clear()
    stale = true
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
      // 窗口宽度变化会改变表格换行，行高需要重新实测。
      stale = true
      measure()
    })
    observer.observe(viewport.value)
    measure()
    syncHeights()
  })
  watch([virtual, () => items.value.length], measure, { flush: 'post' })
  watch(visible, syncHeights, { flush: 'post' })
  watch(items, () => { stale = true; syncHeights() }, { flush: 'post' })
  onUnmounted(() => {
    media.removeEventListener('change', changeLayout)
    win.removeEventListener('resize', changeLayout)
    doc.removeEventListener('visibilitychange', changeLayout)
    globalThis.cancelAnimationFrame?.(frame)
    observer?.disconnect()
  })
  return {
    desktop, viewport, rowHeight, followHeight, virtual, visible, before, after,
    totalHeight: computed(() => metrics.value.total),
    headerHeight,
    measure, queueMeasure, offsetOf, offsetAtTime, syncHeights,
  }
}