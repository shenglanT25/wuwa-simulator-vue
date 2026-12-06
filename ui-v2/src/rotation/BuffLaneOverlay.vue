<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import './buffLaneOverlay.css'

const props = defineProps({
  lanes: { type: Array, default: () => [] },
  offsetOf: Function,
  offsetAtTime: Function,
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
const lineWidth = computed(() => props.expanded ? 14 : 8)
const subTrackGap = computed(() => props.expanded ? 6 : 4)

function sourceName(rowIdx, fallback) {
  const names = props.sourceNames
  const raw = names instanceof Map ? names.get(rowIdx) ?? names.get(String(rowIdx)) : names?.[rowIdx]
  const value = typeof raw === 'string' ? raw : raw?.name
  return value || fallback || '来源不明'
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

function sourceRowIndexOf(lane, window = {}) {
  const raw = window.sourceRowIdx !== undefined ? window.sourceRowIdx
    : window.rowIndex !== undefined ? window.rowIndex
      : lane.sourceRowIdx !== undefined ? lane.sourceRowIdx
        : lane.rowIndex
  if (raw == null) return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

function windowsOf(lane) {
  if (Array.isArray(lane.windows)) return lane.windows
  if (Array.isArray(lane.items)) return lane.items
  if (lane.start != null && lane.end != null) return [lane]
  return []
}

// 一个来源技能一列；core 已分列或同名来源多条 lane 都会在这里合并。
const columns = computed(() => {
  const byName = new Map()
  for (const [laneIndex, lane] of props.lanes.entries()) {
    const rowIdx = sourceRowIndexOf(lane)
    const name = lane.sourceName || sourceName(rowIdx, lane.name)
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
      const end = number(window.end ?? window.to ?? window.endTime, start)
      if (end <= start) continue
      column.windows.push({
        buffId: window.buffId ?? window.id ?? lane.buffId ?? lane.id ?? '',
        buffName: window.buffName ?? window.name ?? lane.buffName ?? lane.name ?? name,
        sourceRowIdx: sourceRowIndexOf(lane, window),
        start,
        end,
        order: number(window.order, windowIndex),
      })
    }
  }
  return [...byName.values()]
})

const layout = computed(() => {
  const total = Math.max(0, number(props.totalHeight))
  const width = lineWidth.value
  const gap = subTrackGap.value
  const timeOffset = time => {
    const mapped = props.offsetAtTime?.(time)
    if (mapped != null && Number.isFinite(Number(mapped))) return Math.min(total, Math.max(0, Number(mapped)))
    const duration = number(props.duration)
    return Math.min(total, duration > 0 ? number(time) / duration * total : total)
  }
  return columns.value.map(column => {
    const subTrackEnds = []
    const items = [...column.windows].sort((a, b) => {
      const aRow = a.sourceRowIdx == null ? null : props.offsetOf?.(a.sourceRowIdx)
      const bRow = b.sourceRowIdx == null ? null : props.offsetOf?.(b.sourceRowIdx)
      const aY = aRow != null && Number.isFinite(Number(aRow)) ? Number(aRow) : timeOffset(a.start)
      const bY = bRow != null && Number.isFinite(Number(bRow)) ? Number(bRow) : timeOffset(b.start)
      return aY - bY || a.start - b.start || a.end - b.end || a.order - b.order
    }).map(window => {
      const rowOffset = window.sourceRowIdx == null ? null : props.offsetOf?.(window.sourceRowIdx)
      const startY = rowOffset != null && Number.isFinite(Number(rowOffset)) ? Number(rowOffset) : timeOffset(window.start)
      const endY = Math.min(total, Math.max(startY + 2, timeOffset(window.end)))
      let subTrack = subTrackEnds.findIndex(end => end <= window.start)
      if (subTrack < 0) subTrack = subTrackEnds.length
      subTrackEnds[subTrack] = window.end
      return {
        ...window,
        subTrack,
        left: TRACK_PADDING + subTrack * (width + gap),
        top: Math.max(0, startY - HEADER_HEIGHT),
        width,
        height: Math.max(2, endY - startY),
      }
    })
    const count = Math.max(1, subTrackEnds.length)
    return {
      ...column,
      items,
      width: Math.max(laneWidth.value, TRACK_PADDING * 2 + count * (width + gap) - gap),
    }
  })
})

const overlayWidth = computed(() => layout.value.reduce((sum, column) => sum + column.width, 0))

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
    :class="{ 'is-expanded': expanded }" :style="{ width: `${overlayWidth}px`, height: `${totalHeight}px` }">
    <div v-for="(column, index) in layout" :key="column.key" class="buff-lane-column" :data-lane-key="column.key"
      :style="{ width: `${column.width}px`, '--lane-index': index, '--lane-width': `${column.width}px`, '--lane-color': column.color }">
      <button type="button" class="buff-lane-toggle" :aria-expanded="expanded"
        :aria-label="`${expanded ? '收起' : '展开'}来源：${column.sourceName}`" @click.stop="emit('toggle', !expanded, column.key)">
        <span class="buff-lane-title">{{ expanded ? column.sourceName : column.sourceName.slice(0, 1) }}</span>
        <span aria-hidden="true">{{ expanded ? '⇔' : '↔' }}</span>
      </button>
      <div class="buff-lane-track">
        <button v-for="window in column.items" :key="`${window.sourceRowIdx}-${window.buffId}-${window.start}-${window.end}`"
          type="button" class="buff-window" :data-source-row-index="window.sourceRowIdx" :data-buff-id="window.buffId"
          :data-subtrack="window.subTrack" :data-start="window.start" :data-end="window.end"
          :aria-label="`${column.sourceName} · ${window.buffName} · ${window.start}–${window.end} 秒`"
          :style="{ left: `${window.left}px`, top: `${window.top}px`, width: `${window.width}px`, height: `${window.height}px` }"
          @click.stop="selectWindow(column, window)">
          <span class="buff-window-dot" aria-hidden="true"></span>
          <span class="buff-window-line" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </div>
</template>
