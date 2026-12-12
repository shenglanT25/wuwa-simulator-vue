<script setup>
import { computed } from 'vue'
import { buffStates, describeBuffWindow } from './buffRowTracking.js'
import './axisBuffTracking.css'

const props = defineProps({ tracking: Object })
const { selected, selectedBuff, windows, options, inspections, error, loadCandidates, hideCandidates, selectSource } = props.tracking
const names = computed(() => {
  const counts = new Map()
  for (const { name } of options.value) counts.set(name, (counts.get(name) ?? 0) + 1)
  return counts
})
</script>

<template>
  <div class="axis-buff-controls" aria-label="Buff 追踪">
    <label>Buff 追踪
      <select v-model="selected" aria-label="按 Buff 筛选">
        <option value="">全部 Buff</option>
        <option v-for="{ id, name } in options" :key="id" :value="id">{{ names.get(name) > 1 ? `${name} · ${id}` : name }}</option>
      </select>
    </label>
    <button v-if="!inspections" type="button" @click="loadCandidates">检查未触发候选</button>
    <button v-else type="button" @click="hideCandidates">隐藏候选检查</button>
    <span v-if="error" role="status">部分候选未能读取；只显示已有证据。</span>
    <div class="axis-buff-legend" aria-label="状态图例">
      <span v-for="({ mark, label }, state) in buffStates" :key="state" :data-buff-state="state">{{ mark }} {{ label }}</span>
      <span>空白：无相关证据，不判未触发；+N：可按 Buff 筛选查看</span>
    </div>
    <details v-if="selectedBuff" :key="selectedBuff.id" class="axis-buff-windows">
      <summary>{{ selectedBuff.name }} · 查看窗口记录（{{ windows.length }}）</summary>
      <ul v-if="windows.length">
        <li v-for="(window, index) in windows" :key="window.sequence ?? index">
          <span>{{ describeBuffWindow(window) }}</span>
          <button v-if="window.triggerConfirmed && Number.isInteger(window.sourceRowIdx)" type="button" @click="selectSource(window.sourceRowIdx)">定位第 {{ window.sourceRowIdx + 1 }} 步</button>
        </li>
      </ul>
      <p v-else>未记录开窗。本轴可能只有候选或命中读数。</p>
    </details>
  </div>
</template>
