<script setup>
import { computed } from 'vue'
import { anomalyBarText, anomalyKindLabel, blockingAnomalies, noteAnomalies } from './resourceAnomaly.js'

// 轴级「资源异常事件条」：判定只有一份（result.resourceAnomalies），这里只列**未处置**的条目。
// 点条目 ⇒ 打开那一行的检查器（两个选择在行里做）；「定位来源行」⇒ 跳到生成那一行。
// 被动方（阈值/线性）的条目会一直挂到最底行，处置一个只固定当前时刻。
const props = defineProps({ data: Object, names: { type: Map, default: () => new Map() } })
const emit = defineEmits(['locate'])
const open = computed(() => blockingAnomalies(props.data))
const notes = computed(() => noteAnomalies(props.data))
const text = computed(() => anomalyBarText(props.data))
const nameOf = key => props.names?.get?.(key) || key
</script>

<template>
  <div v-if="text" class="resource-anomaly-bar" data-resource-anomaly-bar :data-open="open.length">
    <strong class="bar-title">⚠ {{ text }}</strong>
    <ul v-if="open.length" class="bar-list">
      <li v-for="item in open" :key="item.id">
        <button type="button" :data-anomaly-row="item.rowIndex" @click="emit('locate', item.rowIndex)">
          第 {{ item.rowIndex + 1 }} 步 · {{ nameOf(item.chr) }}【{{ item.label }}】
          <small>{{ anomalyKindLabel(item.kind) }}</small>
        </button>
        <button type="button" class="bar-src" :data-anomaly-src="item.srcRowIndex" @click="emit('locate', item.srcRowIndex)">
          来源 第 {{ item.srcRowIndex + 1 }} 步
        </button>
      </li>
    </ul>
    <ul v-if="notes.length" class="bar-list is-notes">
      <li v-for="item in notes" :key="`n-${item.id}`">
        <button type="button" class="bar-note" :data-anomaly-note-row="item.rowIndex" @click="emit('locate', item.rowIndex)">
          第 {{ item.rowIndex + 1 }} 步 · {{ nameOf(item.chr) }}【{{ item.label }}】<small>部分生成未知（已自动处理）</small>
        </button>
      </li>
    </ul>
    <p v-if="!open.length && !notes.length" class="bar-done">全部已处置，数字按处置口径结算。</p>
  </div>
</template>

<style scoped>
.resource-anomaly-bar { display: flex; flex-wrap: wrap; gap: .4rem .7rem; align-items: center;
  margin-block: .4rem; padding: .35rem .55rem; border: 1px solid var(--danger, #ff9e95);
  border-radius: .4rem; background: color-mix(in srgb, var(--danger, #ff9e95) 8%, transparent); }
.bar-title { font-size: .84rem; }
.bar-list { display: flex; flex-wrap: wrap; gap: .3rem; margin: 0; padding: 0; list-style: none; }
.bar-list li { display: flex; align-items: center; gap: .25rem; }
.bar-list button { min-height: 28px; font-size: .8rem; }
.bar-list small { color: var(--muted); margin-inline-start: .2rem; }
.bar-src { border-style: dashed; }
.bar-list.is-notes button { border-color: var(--accent); color: var(--accent); }
.bar-done { margin: 0; font-size: .8rem; color: var(--accent); }
</style>