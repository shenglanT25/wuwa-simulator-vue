<script setup>
import { computed, ref } from 'vue'
import { openStepRangeError } from './axisStructure.js'

const props = defineProps({ selectedCount: Number, allSelected: Boolean, hasSelection: Boolean, count: Number })
const emit = defineEmits(['selectAll', 'invert', 'remove', 'removeRange', 'exit'])
const rangeStart = ref(1)
const rangeEnd = ref(2)
const rangeError = computed(() => openStepRangeError(Array(props.count), rangeStart.value, rangeEnd.value))
function removeRange() {
  if (!rangeError.value) emit('removeRange', rangeStart.value, rangeEnd.value)
}
</script>

<template>
  <div v-if="count" class="axis-batch-bar" role="group" aria-label="批量选择">
    <span>已选 {{ selectedCount }} 步</span>
    <button type="button" @click="emit('selectAll')">{{ allSelected ? '取消全选' : '全选' }}</button>
    <button type="button" @click="emit('invert')">反选</button>
    <button type="button" :disabled="!hasSelection" @click="emit('remove')">删除所选</button>
    <button type="button" @click="emit('exit')">退出批量</button>
    <form class="axis-step-range" aria-label="按步数开区间删除" data-step-range @submit.prevent="removeRange">
      <label>起始步（不含）<input v-model.number="rangeStart" type="number" min="1" :max="count" step="1" required></label>
      <label>结束步（不含）<input v-model.number="rangeEnd" type="number" min="1" :max="count" step="1" required></label>
      <button type="submit" :disabled="Boolean(rangeError)">删除开区间</button>
      <small v-if="rangeError" role="status">{{ rangeError }}</small>
      <small v-else>将删除第 {{ rangeStart + 1 }}–{{ rangeEnd - 1 }} 步，保留两端。</small>
    </form>
  </div>
</template>

<style scoped>
.axis-batch-bar { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem; margin: -.15rem 0 .5rem; font-size: .82rem; }
.axis-batch-bar span { margin-inline-end: .2rem; color: var(--muted); }
.axis-batch-bar button { padding: .22rem .5rem; color: var(--accent); background: transparent; border: 1px solid var(--line); border-radius: .3rem; cursor: pointer; }
.axis-batch-bar button:disabled { cursor: default; opacity: .45; }
.axis-step-range { flex-basis: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)) auto; align-items: end; gap: .35rem .5rem; min-width: 0; padding: .4rem; background: var(--surface); border: 1px solid var(--line); border-radius: .3rem; }
.axis-step-range label { display: grid; gap: .15rem; min-width: 0; color: var(--muted); font-size: .76rem; }
.axis-step-range input { width: 100%; min-width: 0; box-sizing: border-box; padding: .25rem .35rem; color: var(--text); background: var(--background); border: 1px solid var(--line); border-radius: .25rem; font: inherit; }
.axis-step-range small { grid-column: 1 / -1; color: var(--muted); overflow-wrap: anywhere; }
@media (max-width: 720px) {
  .axis-step-range { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .axis-step-range button { grid-column: 1 / -1; }
}
</style>
