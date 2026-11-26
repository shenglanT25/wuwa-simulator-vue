<script setup>
import { formatTime } from './axisAnalysis.js'
const props = defineProps({ windows: Array, range: Object, selected: String })
const emit = defineEmits(['select'])
function position(buff) {
  const { start, end } = props.range
  const percent = t => 100 * Math.max(0, Math.min(1, (t - start) / (end - start || 1)))
  return { left: `${percent(buff.start)}%`, width: `${percent(buff.end) - percent(buff.start)}%` }
}
</script>

<template>
  <details class="buff-windows">
    <summary>Buff 窗口 · {{ windows.length }} 条</summary>
    <p>显示引擎结算后保留的窗口。刷新前的旧窗口可能已被覆盖。点选可筛出账本中记录此 Buff 的命中。</p>
    <ul>
      <li v-for="buff in windows" :key="buff.id">
        <button type="button" :aria-pressed="selected === buff.id" @click="emit('select', buff.id)">{{ buff.name || buff.id }}</button>
        <span>{{ formatTime(buff.start) }}–{{ formatTime(buff.end) }} 秒</span>
        <div v-if="buff.end >= range.start && buff.start <= range.end" class="buff-track" aria-hidden="true"><i :style="position(buff)"></i></div>
      </li>
    </ul>
  </details>
</template>

<style scoped>
summary { cursor: pointer; font-weight: 650; }
p, span { color: var(--muted); font-size: .85rem; }
ul { list-style: none; padding: 0; max-height: 19rem; overflow: auto; }
li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .25rem .75rem; margin-bottom: .5rem; }
button { text-align: start; overflow-wrap: anywhere; }
button[aria-pressed=true] { border-color: var(--accent); color: var(--accent); }
.buff-track { position: relative; grid-column: 1 / -1; height: .3rem; background: var(--line); }
i { position: absolute; height: 100%; min-width: 2px; background: var(--accent); }
</style>
