<script setup>
import { ref, watchPostEffect } from 'vue'
import { formatDamage, formatTime } from './axisAnalysis.js'

const props = defineProps({ points: Array, range: Object })
const canvas = ref(null)
watchPostEffect(() => {
  const context = canvas.value?.getContext('2d')
  if (!context) return
  const { width, height } = canvas.value
  const { start, end } = props.range
  const peak = props.points.reduce((max, point) => Math.max(max, point.cum), 1)
  const x = t => 2 + (t - start) / (end - start || 1) * (width - 4)
  const y = cum => height - 2 - cum / peak * (height - 4)
  context.clearRect(0, 0, width, height)
  context.beginPath()
  context.moveTo(x(start), y(0))
  let previous = 0
  for (const point of props.points) {
    context.lineTo(x(point.t), y(previous))
    context.lineTo(x(point.t), y(point.cum))
    previous = point.cum
  }
  context.lineTo(x(end), y(previous))
  context.lineWidth = 2
  context.strokeStyle = '#efc582'
  context.stroke()
})
</script>

<template>
  <section class="cumulative-chart" aria-label="累计伤害">
    <h3>累计伤害</h3>
    <p>累计末点 <strong data-cumulative-total>{{ formatDamage(points.at(-1)?.cum ?? 0) }}</strong></p>
    <canvas v-if="points.length" ref="canvas" width="1000" height="180" role="img" aria-label="随时间累计的伤害阶梯曲线" />
    <div v-if="points.length" class="axis-scale"><span>{{ formatTime(range.start) }} 秒</span><span>{{ formatTime(range.end) }} 秒</span></div>
  </section>
</template>

<style scoped>
p { margin: .35rem 0; }
canvas { display: block; width: 100%; height: clamp(5rem, 19vh, 11rem); background: var(--background); border-bottom: 1px solid var(--line); }
.axis-scale { display: flex; justify-content: space-between; color: var(--muted); font-size: .82rem; }
</style>
