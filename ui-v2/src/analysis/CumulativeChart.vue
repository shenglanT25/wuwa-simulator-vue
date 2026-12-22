<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatDamage, formatTime } from './axisAnalysis.js'
import { drawCumulativeChart, timelinePercent, timelineTicks } from './chartCoordinates.js'

const props = defineProps({ points: { type: Array, default: () => [] }, baseline: { type: Number, default: 0 },
  series: Array, range: Object, cursor: Number, resourceSeries: { type: Array, default: () => [] },
  stackLine: { type: Boolean, default: true }, heading: { type: String, default: '累计伤害' } })
const emit = defineEmits(['hover', 'select-time'])
const canvas = ref(null)
const focusTime = ref(null)
let resize
let theme
const lines = computed(() => props.series
  ? props.series.filter(line => line.points.length)
  : [{ name: '累计伤害', points: props.points, baseline: props.baseline, holdEnd: true }])
const timed = computed(() => [...new Set(lines.value.flatMap(line => line.points.map(point => point.t)))].sort((a, b) => a - b))
const hasCurve = computed(() => timed.value.length > 0 || (!props.series && props.baseline !== 0))
const ticks = computed(() => {
  let min = 0, max = 1
  for (const line of lines.value) {
    min = Math.min(min, line.baseline ?? 0)
    max = Math.max(max, line.baseline ?? 0)
    for (const point of line.points) { min = Math.min(min, point.cum); max = Math.max(max, point.cum) }
  }
  return Array.from({ length: 5 }, (_, i) => min + (max - min) * i / 4)
})
const layerTicks = computed(() => props.stackLine && props.resourceSeries.some(point => point.yan != null || point.embers != null)
  ? [0, Math.max(160, ...props.resourceSeries.map(point => Math.max(point.yan ?? 0, point.embers ?? 0)))] : [])
const cursorInRange = computed(() => Number.isFinite(props.cursor) && props.cursor >= props.range.start && props.cursor <= props.range.end)
const compact = value => Math.abs(value) >= 10000 ? `${formatTime(Math.round(value / 1000) / 10)}万` : formatDamage(value)
const pct = time => `${timelinePercent(time, props.range)}%`
function draw() {
  if (canvas.value) drawCumulativeChart(canvas.value, { range: props.range, lines: lines.value, ticks: ticks.value,
    layerTicks: layerTicks.value, resources: props.resourceSeries })
}
watch(canvas, (element, previous) => { if (previous) resize?.unobserve(previous); if (element) resize?.observe(element); draw() }, { flush: 'post' })
watch(() => [lines.value, ticks.value, layerTicks.value, props.range, props.resourceSeries], draw, { flush: 'post' })
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined') { resize = new ResizeObserver(draw); if (canvas.value) resize.observe(canvas.value) }
  if (typeof MutationObserver !== 'undefined') {
    theme = new MutationObserver(draw)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-theme'] })
  }
  draw()
})
onBeforeUnmount(() => { resize?.disconnect(); theme?.disconnect() })
function nearestTime(event) {
  const rect = canvas.value.getBoundingClientRect()
  const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)))
  const time = props.range.start + fraction * (props.range.end - props.range.start)
  return timed.value.reduce((best, item) => best === null || Math.abs(item - time) < Math.abs(best - time) ? item : best, null)
}
function setCursor(time) { focusTime.value = time; emit('hover', time) }
function keyMove(event) {
  if (!timed.value.length || !['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].includes(event.key)) return
  event.preventDefault()
  if (event.key === 'Enter' || event.key === ' ') { emit('select-time', focusTime.value ?? timed.value[0]); return }
  const current = Math.max(0, timed.value.indexOf(focusTime.value))
  const end = timed.value.length - 1
  const next = { Home: 0, End: end, ArrowLeft: Math.max(0, current - 1), ArrowRight: Math.min(end, current + 1) }[event.key]
  setCursor(timed.value[next])
}
function valueAt(line, time) {
  if (!line.holdEnd && time > line.points.at(-1)?.t) return '—'
  return formatDamage(line.points.findLast(point => point.t <= time)?.cum ?? line.baseline ?? 0)
}
const dataOpen = ref(false)
</script>

<template>
  <section class="cumulative-chart" :aria-label="heading">
    <header class="analysis-chart-heading">
      <h3>{{ heading }}</h3>
      <span v-if="!series && points.length" class="analysis-chart-total">末点 {{ formatDamage(points.at(-1).cum) }}</span>
    </header>
    <ul v-if="series && lines.length" class="analysis-series-legend">
      <li v-for="(line, index) in lines" :key="line.key" :data-tone="index"><i aria-hidden="true"></i>{{ line.name }}</li>
    </ul>
    <div v-if="hasCurve" class="analysis-plot-grid cumulative-plot">
      <div class="chart-y" aria-hidden="true"><span v-for="value in [...ticks].reverse()" :key="value">{{ compact(value) }}</span></div>
      <div class="chart-canvas-wrap">
        <canvas ref="canvas" tabindex="0" role="img" aria-label="累计伤害曲线。方向键移动，回车查看，数据见下方表格。"
          @pointermove="setCursor(nearestTime($event))" @pointerleave="emit('hover', null)"
          @focus="setCursor(focusTime ?? timed[0] ?? null)" @blur="emit('hover', null)"
          @click="emit('select-time', nearestTime($event))" @keydown="keyMove" />
        <div v-if="cursorInRange" class="analysis-crosshair" :style="{ left: pct(cursor) }" aria-hidden="true"></div>
        <div v-if="cursorInRange" class="analysis-chart-tooltip" :class="{ 'at-right': timelinePercent(cursor, range) > 52 }">
          <b>{{ formatTime(cursor) }} 秒</b>
          <span v-for="line in lines" :key="line.key || line.name">{{ line.name }} {{ valueAt(line, cursor) }}</span>
        </div>
      </div>
      <div v-if="layerTicks.length" class="chart-y chart-layers" aria-label="焰光／烈阳余烬"><span>{{ layerTicks[1] }}</span><span>0</span></div>
      <div class="analysis-time-axis" aria-hidden="true">
        <span v-for="(time, index) in timelineTicks(range)" :key="index" :style="{ left: pct(time) }">{{ formatTime(Number(time.toFixed(2))) }}s</span>
      </div>
    </div>
    <p v-else class="analysis-empty">当前范围没有累计伤害记录。</p>
    <p v-if="layerTicks.length" class="analysis-layer-label">副轴：焰光／烈阳余烬</p>
    <details v-if="timed.length" class="analysis-chart-data" @toggle="dataOpen = $event.target.open">
      <summary>查看累计伤害数据</summary>
      <div v-if="dataOpen" class="analysis-table-scroll"><table>
        <thead><tr><th scope="col">秒</th><th v-for="line in lines" :key="line.key || line.name" scope="col">{{ line.name }}</th></tr></thead>
        <tbody><tr v-for="time in timed" :key="time"><th scope="row">{{ formatTime(time) }}</th><td v-for="line in lines" :key="line.key || line.name">{{ valueAt(line, time) }}</td></tr></tbody>
      </table></div>
    </details>
  </section>
</template>
