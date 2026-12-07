<script setup>
import { computed } from 'vue'
import { formatMatrixWeapon } from './teamMatrixConfig.js'

const props = defineProps({
  variants: { type: Array, default: () => [] },
  series: { type: Array, default: undefined },
  metric: { type: String, default: 'practicalDamage' },
  metricLabel: { type: String, default: '实战总伤' },
  selectedKey: { type: String, default: '' },
})
const emit = defineEmits(['select'])
const margin = { left: 76, right: 24, top: 34, bottom: 62 }
const height = 380
const displaySeries = computed(() => props.series ?? [{ key: 'current', name: '当前队伍', variants: props.variants }])
const seriesColors = ['var(--accent)', '#81c9c6', '#aeb1f0', '#e7a4c5', '#9daebc', '#efc582']
const seriesItems = computed(() => displaySeries.value.map((series, index) => ({ ...series, color: seriesColors[index % seriesColors.length] })))
const pointCount = computed(() => Math.max(1, ...seriesItems.value.map(series => series.variants.length)))
const width = computed(() => Math.max(1120, margin.left + margin.right + (pointCount.value - 1) * 12))
const plotWidth = computed(() => width.value - margin.left - margin.right)
const plotHeight = height - margin.top - margin.bottom
const maximum = computed(() => Math.max(1, ...seriesItems.value.flatMap(series => series.variants.map(row => Number(row[props.metric]) || 0))))
const yMax = computed(() => {
  const raw = maximum.value * 1.08
  const power = 10 ** Math.floor(Math.log10(raw))
  return Math.ceil(raw / power) * power
})
const xOf = index => margin.left + (pointCount.value > 1 ? index * plotWidth.value / (pointCount.value - 1) : plotWidth.value / 2)
const yOf = value => margin.top + plotHeight - (Math.max(0, Number(value) || 0) / yMax.value) * plotHeight
const pointsOf = series => series.variants.map((row, index) => ({ ...row, x: xOf(index), y: yOf(row[props.metric]) }))
const ticks = computed(() => Array.from({ length: 5 }, (_, index) => ({ value: yMax.value * index / 4, y: yOf(yMax.value * index / 4) })))
const xTicks = computed(() => [...new Set([0, Math.floor((pointCount.value - 1) / 4), Math.floor((pointCount.value - 1) / 2), Math.floor((pointCount.value - 1) * 3 / 4), pointCount.value - 1])])
const pointLabel = point => Object.values(point.values ?? {}).map(value => `${value.name} ${value.chain}链/${formatMatrixWeapon(value.weapon)}`).join('；')
const pointValue = point => Number(point[props.metric] ?? 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
</script>

<template>
  <div class="team-matrix-chart-scroll">
    <svg class="team-matrix-chart" :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="`${metricLabel}，${seriesItems.length} 条序列，${pointCount} 个养成变体折线图`">
      <text x="16" y="20" class="chart-title">{{ metricLabel }}</text>
      <g class="chart-legend"><text v-for="(series, index) in seriesItems" :key="series.key" :x="width - 540 + index * 90" y="20" :style="{ fill: series.color }">{{ series.name }}</text></g>
      <g v-for="tick in ticks" :key="tick.value" class="chart-grid">
        <line x1="76" :y1="tick.y" :x2="width - margin.right" :y2="tick.y" />
        <text x="68" :y="tick.y + 4" text-anchor="end">{{ Math.round(tick.value).toLocaleString('zh-CN') }}</text>
      </g>
      <g v-for="index in xTicks" :key="index" class="chart-x-ticks">
        <line x1="xOf(index)" y1="318" x2="xOf(index)" y2="324" />
        <text :x="xOf(index)" y="340" text-anchor="middle">{{ index + 1 }}</text>
      </g>
      <g v-for="series in seriesItems" :key="series.key" :data-series="series.key">
        <polyline :points="pointsOf(series).map(point => `${point.x},${point.y}`).join(' ')" :style="{ stroke: series.color }" />
        <g v-for="(point, index) in pointsOf(series)" :key="point.key">
          <circle :cx="point.x" :cy="point.y" :r="selectedKey === point.key ? 6 : 4" :class="{ selected: selectedKey === point.key }" :style="{ stroke: series.color }"
            :data-key="point.key" :aria-label="`${pointLabel(point)}，${pointValue(point)}`"
            @click="emit('select', point)" @keydown.enter="emit('select', point)" tabindex="0">
            <title>{{ pointLabel(point) }} · {{ pointValue(point) }}</title>
          </circle>
        </g>
      </g>
      <text x="12" y="366" class="chart-axis-note">横轴：变体序号；悬停查看三人链数与武器阶</text>
    </svg>
  </div>
</template>

<style scoped>
.team-matrix-chart-scroll { width: 100%; overflow-x: auto; border: 1px solid var(--line); border-radius: .5rem; background: var(--surface); }
.team-matrix-chart { display: block; width: auto; min-width: 100%; height: 380px; }
.chart-title { fill: var(--text); font-size: 14px; font-weight: 650; }
.chart-legend text { font-size: 12px; }
.chart-grid line, .chart-x-ticks line { stroke: var(--line); stroke-width: 1; }
.chart-grid text, .chart-x-ticks text, .chart-axis-note { fill: var(--muted); font-size: 11px; }
polyline { fill: none; stroke: var(--accent); stroke-width: 2; }
circle { fill: var(--surface); stroke: var(--accent); stroke-width: 2; cursor: pointer; }
circle.selected { fill: var(--accent); stroke-width: 3; }
circle:focus-visible { outline: none; stroke-width: 5; filter: drop-shadow(0 0 2px var(--text)); }
</style>
