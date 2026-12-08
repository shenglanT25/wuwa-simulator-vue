<script setup>
import { computed, ref } from 'vue'
import AxisTimingBar from './AxisTimingBar.vue'
import AxisBatchBar from './AxisBatchBar.vue'
import { deriveCopySegments } from './axisStructure.js'

const props = defineProps({ count: Number, timing: Object, idealEnd: Number, currentRows: { type: Array, default: () => [] },
  canUndo: Boolean, canRedo: Boolean, undoLabel: String, redoLabel: String,
  batchMode: Boolean, selectedCount: Number, allSelected: Boolean, hasSelection: Boolean, copying: Boolean })
const emit = defineEmits(['sort', 'marker', 'copySegment', 'applyTiming', 'copyLoop', 'deleteSegment', 'removeRange',
  'undo', 'redo', 'enterBatch', 'exitBatch', 'selectAll', 'invert', 'removeSelected'])
const from = ref(1)
const to = ref(1)
const copies = ref(2)
const gap = ref(0.2)
const copySegments = computed(() => deriveCopySegments(props.currentRows, props.timing))
function segmentTitle(item, index) {
  return `复制段 ${index + 1}：${item.start}–${item.end} 秒，${item.rowCount} 行；点击删除整段`
}
</script>

<template>
  <div class="axis-toolbar">
    <div class="axis-toolbar-main" aria-label="轴主操作">
      <button type="button" :disabled="!canUndo" :title="canUndo ? `撤回：${undoLabel}` : '暂无可撤回操作'" @click="emit('undo')">撤回</button>
      <button type="button" :disabled="!canRedo" :title="canRedo ? `重做：${redoLabel}` : '暂无可重做操作'" @click="emit('redo')">重做</button>
      <button type="button" :disabled="!$props.count" @click="emit('sort')">按时间排序</button>
    </div>
    <details class="axis-toolbar-group">
      <summary>行操作</summary>
      <div class="axis-toolbar-group-body">
        <form class="axis-range" @submit.prevent="emit('copySegment', from, to, copies, gap)">
          <label>起始步<input v-model.number="from" type="number" min="1" :max="$props.count" required></label>
          <label>结束步<input v-model.number="to" type="number" :min="from" :max="$props.count" required></label>
          <label>总份数<input v-model.number="copies" type="number" min="2" max="50" required></label>
          <label>间隔（秒）<input v-model.number="gap" type="number" min="0" step="any" required></label>
          <button type="submit" :disabled="!$props.count">按行复制</button>
        </form>
        <div class="axis-row-actions">
          <button type="button" :class="{ 'is-active': batchMode }" @click="emit(batchMode ? 'exitBatch' : 'enterBatch')">{{ batchMode ? '退出批量' : '批量选择／删除' }}</button>
        </div>
        <AxisBatchBar v-if="batchMode" :selected-count="selectedCount" :all-selected="allSelected" :has-selection="hasSelection" :count="$props.count"
          @select-all="emit('selectAll', !allSelected)" @invert="emit('invert')" @remove="emit('removeSelected')" @remove-range="emit('removeRange', $event)" @exit="emit('exitBatch')" />
        <div v-if="copySegments.length" class="axis-copy-segments" aria-label="删除复制段">
          <button v-for="(item, index) in copySegments" :key="`${item.start}-${item.end}-${index}`" type="button"
            :title="segmentTitle(item, index)" :aria-label="`删除复制段 ${index + 1}`" @click="emit('deleteSegment', index)">删除复制段 {{ index + 1 }}（{{ item.rowCount }} 行）</button>
        </div>
      </div>
    </details>
    <details class="axis-toolbar-group">
      <summary>循环与时间轴</summary>
      <div class="axis-toolbar-group-body">
        <button type="button" @click="emit('marker')">末尾加进战标记</button>
        <AxisTimingBar :timing="timing" :ideal-end="idealEnd" :rows="currentRows" :copying="copying" :show-copy-segments="false" @apply="emit('applyTiming', $event)" @copy-loop="emit('copyLoop', $event)" />
      </div>
    </details>
  </div>
</template>

<style scoped>
.axis-toolbar { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr); gap: .45rem; align-items: start; }
.axis-toolbar-main { display: flex; flex-wrap: wrap; gap: .35rem; }
.axis-toolbar-group { min-width: 0; }
.axis-toolbar-group summary { cursor: pointer; color: var(--muted); }
.axis-toolbar-group-body { display: grid; gap: .45rem; margin-top: .35rem; }
.axis-toolbar button.is-active { color: var(--background); background: var(--accent); border-color: var(--accent); }
.axis-range { display: flex; flex-wrap: wrap; gap: .35rem; align-items: end; }
.axis-range label { display: grid; gap: .15rem; min-width: 5rem; color: var(--muted); font-size: .76rem; }
.axis-range input { width: 100%; min-width: 0; }
.axis-row-actions { display: flex; gap: .35rem; }
.axis-toolbar :deep(.axis-batch-bar) { flex-basis: 100%; }
.axis-copy-segments { display: flex; flex-wrap: wrap; gap: .35rem; }
@media (max-width: 720px) {
  .axis-toolbar { grid-template-columns: 1fr; }
  .axis-range label { flex: 1 1 6rem; }
}
</style>
