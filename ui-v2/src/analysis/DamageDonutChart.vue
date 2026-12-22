<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatDamage } from '../format/damage.js'

const props = defineProps({
  slices: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  initialWidth: { type: Number, default: 640 },
  caption: { type: String, default: '合计伤害' },
  ariaLabel: { type: String, default: '' },
})

const wrap = ref(null)
const clampWidth = value => Math.max(280, Math.min(820, Math.round(Number(value) || 640)))
const width = ref(clampWidth(props.initialWidth))
let observer = null
function measure() {
  const value = wrap.value?.clientWidth
  if (Number.isFinite(value) && value > 0) width.value = clampWidth(value)
}
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && wrap.value) {
    observer = new ResizeObserver(measure)
    observer.observe(wrap.value)
  }
})
onBeforeUnmount(() => { observer?.disconnect(); observer = null })
watch(() => props.initialWidth, value => {
  if (!wrap.value?.clientWidth) width.value = clampWidth(value)
})

const positiveSlices = computed(() => (Array.isArray(props.slices) ? props.slices : [])
  .filter(slice => slice && Number.isFinite(slice.damage) && slice.damage > 0 && Number.isFinite(slice.ratio) && slice.ratio > 0))
const chartTotal = computed(() => {
  if (Number.isFinite(props.total) && props.total > 0) return props.total
  return positiveSlices.value.reduce((sum, slice) => sum + slice.damage, 0)
})

function textWidth(text, fontSize) {
  let sum = 0
  for (const char of String(text ?? '')) sum += /[\u2e80-\u9fff\uff00-\uffef]/.test(char) ? fontSize : fontSize * 0.56
  return sum
}
function fitLabel(value, maxWidth, fontSize) {
  const text = String(value ?? '')
  if (!text) return ''
  const charWidth = char => /[\u2e80-\u9fff\uff00-\uffef]/.test(char) ? fontSize : fontSize * 0.56
  let used = 0
  let out = ''
  for (const char of text) {
    const next = charWidth(char)
    if (used + next > maxWidth) {
      const suffixWidth = fontSize * 0.9
      let cut = out
      let widthCut = used
      while (cut && widthCut + suffixWidth > maxWidth) {
        const last = cut.slice(-1)
        widthCut -= charWidth(last)
        cut = cut.slice(0, -1)
      }
      return `${cut}…`
    }
    out += char
    used += next
  }
  return out
}
function splitLabelLines(value, maxWidth, fontSize) {
  const text = String(value ?? '')
  if (!text) return ['']
  if (textWidth(text, fontSize) <= maxWidth) return [text]
  const parts = text.split(' · ')
  if (parts.length >= 2) {
    return [fitLabel(parts[0], maxWidth, fontSize), fitLabel(parts.slice(1).join(' · '), maxWidth, fontSize)]
  }
  return [fitLabel(text, maxWidth, fontSize)]
}

function spreadSide(items, { cy, outerR, minY, maxY, gap }) {
  const sorted = [...items].sort((left, right) => left.desiredY - right.desiredY)
  let previous = -Infinity
  for (const item of sorted) {
    item.labelY = Math.max(minY, cy + item.desiredY * outerR * 0.82, previous + gap)
    previous = item.labelY
  }
  const overflow = (sorted.at(-1)?.labelY ?? minY) - maxY
  if (overflow > 0) {
    for (const item of sorted) item.labelY -= overflow
    previous = -Infinity
    for (const item of sorted) {
      item.labelY = Math.max(minY, item.labelY, previous + gap)
      previous = item.labelY
    }
  }
  return sorted
}

const layout = computed(() => {
  const W = width.value
  const slices = positiveSlices.value
  const narrow = W < 520
  const total = chartTotal.value
  if (!slices.length) return { W, H: 0, narrow, slices: [], labels: [], totalText: formatDamage(total) }
  const outerR = narrow ? Math.max(50, Math.min(86, W * 0.205)) : Math.max(86, Math.min(128, W * 0.195))
  const innerR = outerR * 0.59
  const gap = narrow ? 48 : 40
  const fontSize = narrow ? 10.5 : 12
  const pctSize = narrow ? 10.5 : 12.5
  const padTop = 24
  let cursor = 0
  const arcs = []
  for (const slice of slices) {
    const span = Math.max(0, Number(slice.ratio) || 0) * 360
    if (!span) continue
    const start = cursor
    const end = cursor + span
    cursor = end
    const mid = (start + end) / 2
    const rad = mid * Math.PI / 180
    arcs.push({
      ...slice, start, end, mid,
      dirX: Math.sin(rad), dirY: -Math.cos(rad), span,
      side: Math.sin(rad) >= 0 ? 'right' : 'left',
    })
  }
  const perSide = {
    left: arcs.filter(item => item.side === 'left').length,
    right: arcs.filter(item => item.side === 'right').length,
  }
  const maxSide = Math.max(1, perSide.left, perSide.right)
  const H = Math.max(narrow ? 216 : 276, outerR * 2 + 48, maxSide * gap + padTop * 2 + 4)
  const cx = W / 2
  const cy = H / 2
  const leaderGap = narrow ? 9 : 14
  const elbowGap = narrow ? 6 : 9
  const minY = padTop
  const maxY = H - padTop
  const sideItems = { left: [], right: [] }
  for (const arc of arcs) {
    const startPt = { x: cx + arc.dirX * (outerR + 1), y: cy + arc.dirY * (outerR + 1) }
    const elbowX = cx + (arc.side === 'right' ? 1 : -1) * (outerR + elbowGap)
    const anchorX = cx + (arc.side === 'right' ? 1 : -1) * (outerR + leaderGap)
    const textX = anchorX + (arc.side === 'right' ? 4 : -4)
    const maxTextWidth = arc.side === 'right' ? W - textX - 6 : textX - 6
    const fullLabel = arc.label ?? arc.key
    const labelLines = splitLabelLines(fullLabel, Math.max(36, maxTextWidth), fontSize)
    sideItems[arc.side].push({ ...arc, startPt, elbowX, anchorX, textX, maxTextWidth, fullLabel, labelLines,
      desiredY: arc.dirY, textAnchor: arc.side === 'right' ? 'start' : 'end' })
  }
  const lineH = Math.ceil(fontSize * 1.24)
  const labels = [
    ...spreadSide(sideItems.left, { cy, outerR, minY, maxY, gap }),
    ...spreadSide(sideItems.right, { cy, outerR, minY, maxY, gap }),
  ].map(item => {
    const percent = Math.max(0, item.ratio * 100).toFixed(1)
    const pctH = Math.ceil(pctSize * 1.25)
    const blockH = item.labelLines.length * lineH + pctH
    const top = item.labelY - blockH / 2
    return {
      ...item,
      percentText: `${percent}%`,
      points: `${item.startPt.x.toFixed(2)},${item.startPt.y.toFixed(2)} ${item.elbowX.toFixed(2)},${item.labelY.toFixed(2)} ${item.anchorX.toFixed(2)},${item.labelY.toFixed(2)}`,
      labelYs: item.labelLines.map((ignored, index) => top + lineH * index + fontSize * 0.96),
      percentYText: top + item.labelLines.length * lineH + pctSize * 0.96,
      slicePath: ringPath(cx, cy, outerR, innerR, item.start, item.end),
    }
  })
  const order = new Map(slices.map((slice, index) => [slice.key, index]))
  labels.sort((left, right) => (order.get(left.key) ?? 0) - (order.get(right.key) ?? 0))
  return {
    W, H, narrow, cx, cy, outerR, innerR, fontSize, pctSize, labels, totalText: formatDamage(total),
    donutLabel: `伤害占比环形图，共 ${slices.length} 项，合计 ${formatDamage(total)}`,
  }
})

function polar(cx, cy, radius, angle) {
  const rad = angle * Math.PI / 180
  return { x: cx + Math.sin(rad) * radius, y: cy - Math.cos(rad) * radius }
}
function ringPath(cx, cy, outerR, innerR, start, end) {
  if (end - start >= 359.999) {
    return `M ${cx} ${cy - outerR} A ${outerR} ${outerR} 0 1 1 ${cx} ${cy + outerR} A ${outerR} ${outerR} 0 1 1 ${cx} ${cy - outerR} Z `
      + `M ${cx} ${cy - innerR} A ${innerR} ${innerR} 0 1 0 ${cx} ${cy + innerR} A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR} Z`
  }
  const p1 = polar(cx, cy, outerR, start)
  const p2 = polar(cx, cy, outerR, end)
  const p3 = polar(cx, cy, innerR, end)
  const p4 = polar(cx, cy, innerR, start)
  const large = end - start > 180 ? 1 : 0
  return `M ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 ${large} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${innerR} ${innerR} 0 ${large} 0 ${p4.x} ${p4.y} Z`
}
</script>

<template>
  <div ref="wrap" class="damage-donut-chart" :class="{ 'is-narrow': layout.narrow }">
    <svg v-if="layout.labels.length" :viewBox="`0 0 ${layout.W} ${layout.H}`" :width="layout.W" :height="layout.H"
      role="img" :aria-label="ariaLabel || layout.donutLabel">
      <g class="donut-slices">
        <path v-for="arc in layout.labels" :key="arc.key" :d="arc.slicePath" :style="{ fill: arc.color }"
          :fill-rule="arc.span >= 359.999 ? 'evenodd' : undefined" class="donut-slice" :data-slice="arc.key">
          <title>{{ arc.fullLabel }} · {{ formatDamage(arc.damage) }} · {{ arc.percentText }}</title>
        </path>
      </g>
      <circle :cx="layout.cx" :cy="layout.cy" :r="layout.innerR" class="donut-hole" />
      <text :x="layout.cx" :y="layout.cy - 1" text-anchor="middle" class="donut-total"
        :font-size="layout.narrow ? 12 : 14">{{ layout.totalText }}</text>
      <text :x="layout.cx" :y="layout.cy + (layout.narrow ? 14 : 17)" text-anchor="middle" class="donut-caption"
        :font-size="layout.narrow ? 9.5 : 11">{{ caption }}</text>
      <g v-for="item in layout.labels" :key="`callout:${item.key}`" class="donut-callout" :data-callout="item.key">
        <polyline :points="item.points" :style="{ stroke: item.color }" class="donut-leader" />
        <circle :cx="item.startPt.x" :cy="item.startPt.y" r="2.2" :style="{ fill: item.color }" />
        <text v-for="(line, lineIndex) in item.labelLines" :key="`line:${lineIndex}`" :x="item.textX"
          :y="item.labelYs[lineIndex]" :text-anchor="item.textAnchor" class="callout-label"
          :font-size="layout.fontSize">{{ line }}</text>
        <text :x="item.textX" :y="item.percentYText" :text-anchor="item.textAnchor" class="callout-percent"
          :font-size="layout.pctSize">{{ item.percentText }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.damage-donut-chart { width: 100%; min-width: 0; }
.damage-donut-chart svg { display: block; width: 100%; height: auto; max-width: 100%; overflow: visible; }
.donut-slice { stroke: var(--surface); stroke-width: 1.5; transition: opacity .15s ease; }
.donut-slice:hover { opacity: .88; }
.donut-hole { fill: var(--surface); }
.donut-total { fill: var(--accent); font-weight: 700; font-variant-numeric: tabular-nums; }
.donut-caption { fill: var(--muted); }
.donut-leader { fill: none; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; opacity: .9; }
.callout-label { fill: var(--text); font-weight: 600; }
.callout-percent { fill: var(--muted); font-variant-numeric: tabular-nums; }
.donut-callout:focus-visible .callout-label { fill: var(--accent); }
</style>
