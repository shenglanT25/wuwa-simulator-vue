<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import './buffLaneOverlay.css'

const props = defineProps({
  lanes: { type: Array, default: () => [] },
  offsetOf: Function,
  totalHeight: { type: Number, default: 0 },
  duration: { type: Number, default: 0 },
  sourceNames: { type: [Object, Map], default: () => ({}) },
  expanded: Boolean,
})
const emit = defineEmits(['select', 'toggle'])

const COMPACT_WIDTH = 144
const EXPANDED_WIDTH = 240
const TRACK_PADDING = 12
const HEADER_HEIGHT = 30
const mediaQuery = '(min-width: 1024px)'
const desktop = ref(globalThis.matchMedia?.(mediaQuery).matches ?? true)
let media

const laneWidth = computed(() => props.expanded ? EXPANDED_WIDTH : COMPACT_WIDTH)
const trackWidth = computed(() => laneWidth.value - TRACK_PADDING * 2)
const windowHeight = computed(() => props.expanded ? 14 : 8)
const stackStep = computed(() => props.expanded ? 20 : 12)

function sourceName(rowIdx, fallback) {
  const names = props.sourceNames
  const raw = names instanceof Map ? names.get(rowIdx) ?? names.get(String(rowIdx)) : names?.[rowIdx]
  const value = typeof raw === 'string' ? raw : raw?.name
  return value || fallback || `来源 ${Number(rowIdx) + 1}`
}

function colorFor(name) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return `hsl(${hash % 360} 68% 58%)`
}

function number(value, fallback = 0) {
  const next = Number(value)
  return Number.isFinite(next) ? next : fallback
}

function windowsOf(lane) {
  if (Array.isArray(lane.windows)) return lane.windows
  if (Array.isArray(lane.items)) return lane.items
  if (lane.start != null && lane.end != null) return [lane]
  return []
}

// core 可以已分列，也可以给同名来源多条 lane；这里按来源技能名再合并一次，
// 保证“同名同列、异名右排”，且不丢失窗口各自精确的来源行。
const columns = computed(() => {
  const byName = new Map()
  for (const [laneIndex, lane] of props.lanes.entries()) {
    const rowIdx = lane.sourceRowIdx ?? lane.rowIndex ?? laneIndex
    const name = sourceName(rowIdx, lane.sourceName ?? lane.name)
    const key = name || `lane-${laneIndex}`
    if (!byName.has(key)) byName.set(key, {
      key: lane.key ?? lane.id ?? key,
      sourceName: name,
      color: lane.color || colorFor(name),
      windows: [],
    })
    const column = byName.get(key)
    for (const [windowIndex, window] of windowsOf(lane).entries()) {
      const start = Math.max(0, number(window.start ?? window.from ?? window.startTime))
      const end = Math.min(Math.max(0, number(props.duration)), number(window.end ?? window.to ?? window.endTime, start))
      if (end <= start) continue
      column.windows.push({
        buffId: window.buffId ?? window.id ?? lane.buffId ?? lane.id ?? '',
        buffName: window.buffName ?? window.name ?? lane.buffName ?? lane.name ?? name,
        sourceRowIdx: number(window.sourceRowIdx ?? window.rowIndex ?? lane.sourceRowIdx ?? lane.rowIndex, rowIdx),
        start,
        end,
        order: number(window.order, windowIndex),
      })
    }
  }
  return [...byName.values()].map(column => ({
    ...column,
    windows: column.windows.sort((a, b) => a.start - b.start || a.sourceRowIdx - b.sourceRowIdx || a.order - b.order),
  }))
})

const layout = computed(() => {
  const duration = Math.max(0, number(props.duration))
  const height = windowHeight.value
  const step = stackStep.value
  return columns.value.map(column => {
    const placed = []
    for (const window of column.windows) {
      const left = duration > 0 ? window.start / duration * trackWidth.value : 0
      const width = duration > 0 ? Math.max(2, (window.end - window.start) / duration * trackWidth.value) : trackWidth.value
      let top = Math.max(0, number(props.offsetOf?.(window.sourceRowIdx)) - HEADER_HEIGHT)
      let guard = 0
      const overlaps = other => left < other.left + other.width && left + width > other.left
        && top < other.top + other.height && top + height > other.top
      while (placed.some(overlaps) && guard++ <= placed.length) top += step
      const item = { ...window, left, width, top, height }
      placed.push(item)
    }
    return { ...column, items: placed }
  })
})

function selectWindow(column, window) {
  emit('select', {
    sourceRowIdx: window.sourceRowIdx,
    buffId: window.buffId,
    buffName: window.buffName,
    sourceName: column.sourceName,
    start: window.start,
    end: window.end,
  })
}

function changeDesktop(event) {
  desktop.value = event.matches
}

onMounted(() => {
  media = globalThis.matchMedia?.(mediaQuery)
  if (!media) return
  desktop.value = media.matches
  media.addEventListener?.('change', changeDesktop)
})
onUnmounted(() => media?.removeEventListener?.('change', changeDesktop))
</script>

<template>
  <div v-if="desktop && layout.length" class="buff-lane-overlay" role="region" aria-label="Buff 时间泳道"
    :class="{ 'is-expanded': expanded }" :style="{ width: `${layout.length * laneWidth}px`, height: `${totalHeight}px` }">
    <div v-for="(column, index) in layout" :key="column.key" class="buff-lane-column" :data-lane-key="column.key"
      :style="{ width: `${laneWidth}px`, '--lane-index': index, '--lane-width': `${laneWidth}px`, '--lane-color': column.color }">
      <button type="button" class="buff-lane-toggle" :aria-expanded="expanded"
        :aria-label="`${expanded ? '收起' : '展开'}来源：${column.sourceName}`" @click.stop="emit('toggle', !expanded, column.key)">
        <span class="buff-lane-title">{{ expanded ? column.sourceName : column.sourceName.slice(0, 1) }}</span>
        <span aria-hidden="true">{{ expanded ? '⇔' : '↔' }}</span>
      </button>
      <div class="buff-lane-track" :style="{ width: `${trackWidth}px` }">
        <button v-for="window in column.items" :key="`${window.sourceRowIdx}-${window.buffId}-${window.start}-${window.end}`"
          type="button" class="buff-window" :data-source-row-index="window.sourceRowIdx" :data-buff-id="window.buffId"
          :data-start="window.start" :data-end="window.end" :aria-label="`${column.sourceName} · ${window.buffName} · ${window.start}–${window.end} 秒`"
          :style="{ left: `${window.left}px`, top: `${window.top}px`, width: `${window.width}px`, height: `${window.height}px` }"
          @click.stop="selectWindow(column, window)">
          <span class="buff-window-dot" aria-hidden="true"></span>
          <span class="buff-window-line" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </div>
</template>
