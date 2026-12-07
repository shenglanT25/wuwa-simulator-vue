<script setup>
import { computed } from 'vue'

const props = defineProps({
  variants: { type: Array, default: () => [] },
  series: { type: Array, default: undefined },
  metric: { type: String, default: 'practicalDamage' },
  metricLabel: { type: String, default: '实战总伤' },
  selectedKey: { type: String, default: '' },
})
const emit = defineEmits(['select'])
const width = 1120
const height = 380
const margin = { left: 76, right: 24, top: 34, bottom: 62 }
const plotWidth = width - margin.left - margin.right
const plotHeight = height - margin.top - margin.bottom
const displaySeries = computed(() => props.series ?? [{ key: 'current', name: '当前队伍', variants: props.variants }])
const seriesColors = ['var(--accent)', '#81c9c6', '#aeb1f0', '#e7a4c5', '#9daebc', '#efc582']
const seriesItems = computed(() => displaySeries.value.map((series, index) => ({ ...series, color: seriesColors[index % seriesColors.length] })))
const pointCount = computed(() => Math.max(1, ...seriesItems.value.map(series => series.variants.length)))
const maximum = computed(() => Math.max(1, ...seriesItems.value.flatMap(series => series.variants.map(row => Number(row[props.metric]) || 0))))
const yMax = computed(() => {
  const raw = maximum.value * 1.08
  const power = 10 ** Math.floor(Math.log10(raw))
  return Math.ceil(raw / power) * power
})
const xOf = index => margin.left + (pointCount.value > 1 ? index * plotWidth / (pointCount.value - 1) : plotWidth / 2)
const yOf = value => margin.top + plotHeight - (Math.max(0, Number(value) || 0) / yMax.value) * plotHeight
const pointsOf = series => series.variants.map((row, index) => ({ ...row, x: xOf(index), y: yOf(row[props.metric]) }))
const groups = computed(() => {
  const source = seriesItems.value.reduce((longest, series) => series.variants.length > longest.variants.length ? series : longest, { variants: [] })
  const variants = source.variants
  const result = []
  for (let start = 0; start < variants.length; start += 14) {
    const group = variants.slice(start, start + 14)
    if (group.length) result.push({ name: group[0].memberName, start, end: start + group.length - 1 })
  }
  return result
})
const ticks = computed(() => Array.from({ length: 5 }, (_, index) => ({ value: yMax.value * index / 4, y: yOf(yMax.value * index / 4) })))
</script>

<template>
  <div class="team-matrix-chart-scroll">
    <svg class="team-matrix-chart" :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="`${metricLabel}，${seriesItems.length} 条序列，${pointCount} 个养成变体折线图`">
      <text x="16" y="20" class="chart-title">{{ metricLabel }}</text>
      <g class="chart-legend"><text v-for="(series, index) in seriesItems" :key="series.key" :x="width - 540 + index * 90" y="20" :style="{ fill: series.color }">{{ series.name }}</text></g>
      <g v-for="tick in ticks" :key="tick.value" class="chart-grid">
        <line x1="76" :y1="tick.y" x2="1096" :y2="tick.y" />
        <text x="68" :y="tick.y + 4" text-anchor="end">{{ Math.round(tick.value).toLocaleString('zh-CN') }}</text>
      </g>
      <g v-for="group in groups" :key="group.name" :data-member-group="group.name">
        <rect :x="xOf(group.start) - 12" y="318" :width="xOf(group.end) - xOf(group.start) + 24" height="24" rx="4" />
        <text :x="(xOf(group.start) + xOf(group.end)) / 2" y="334" text-anchor="middle">{{ group.name }}</text>
      </g>
      <g v-for="series in seriesItems" :key="series.key" :data-series="series.key">
        <polyline :points="pointsOf(series).map(point => `${point.x},${point.y}`).join(' ')" :style="{ stroke: series.color }" />
        <g v-for="(point, index) in pointsOf(series)" :key="point.key" :data-group="Math.floor(index / 14)">
          <circle :cx="point.x" :cy="point.y" :r="selectedKey === point.key ? 6 : 4" :class="{ selected: selectedKey === point.key }" :style="{ stroke: series.color }"
            :data-key="point.key" :aria-label="`${point.memberName}，${point.chain} 链，${point.weapon} 阶，${point[metric]}`"
            @click="emit('select', point)" @keydown.enter="emit('select', point)" tabindex="0">
            <title>{{ point.memberName }} · {{ point.chain }} 链 · {{ point.weapon }} 阶 · {{ point[metric] }}</title>
          </circle>
        </g>
      </g>
      <text x="12" y="366" class="chart-axis-note">每点：链数 0–6 × 武器阶 1/5</text>
    </svg>
  </div>
</template>

<style scoped>
.team-matrix-chart-scroll { width: 100%; overflow-x: auto; border: 1px solid var(--line); border-radius: .5rem; background: var(--surface); }
.team-matrix-chart { display: block; width: 1120px; min-width: 100%; height: 380px; }
.chart-title { fill: var(--text); font-size: 14px; font-weight: 650; }
.chart-legend text { font-size: 12px; }
.chart-grid line { stroke: var(--line); stroke-width: 1; }
.chart-grid text, .chart-axis-note { fill: var(--muted); font-size: 11px; }
[data-member-group] rect { fill: var(--background); }
[data-member-group] text { fill: var(--text); font-size: 12px; }
polyline { fill: none; stroke: var(--accent); stroke-width: 2; }
circle { fill: var(--surface); stroke: var(--accent); stroke-width: 2; cursor: pointer; }
circle.selected { fill: var(--accent); stroke-width: 3; }
circle:focus-visible { outline: none; stroke-width: 5; filter: drop-shadow(0 0 2px var(--text)); }
</style>
