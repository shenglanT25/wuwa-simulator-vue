<script setup>
import { ref } from 'vue'
import AxisTimingBar from './AxisTimingBar.vue'
import AxisBatchBar from './AxisBatchBar.vue'

defineProps({ count: Number, timing: Object, idealEnd: Number, currentRows: { type: Array, default: () => [] },
  canUndo: Boolean, canRedo: Boolean, undoLabel: String, redoLabel: String,
  batchMode: Boolean, selectedCount: Number, allSelected: Boolean, hasSelection: Boolean, copying: Boolean })
const emit = defineEmits(['sort', 'marker', 'copySegment', 'applyTiming', 'copyLoop', 'deleteSegment', 'removeRange',
  'undo', 'redo', 'enterBatch', 'exitBatch', 'selectAll', 'invert', 'removeSelected'])
const from = ref(1)
const to = ref(1)
const copies = ref(2)
const gap = ref(0.2)
</script>

<template>
  <div class="axis-toolbar">
    <button type="button" :disabled="!canUndo" :title="canUndo ? `撤回：${undoLabel}` : '暂无可撤回操作'" @click="emit('undo')">撤回</button>
    <button type="button" :disabled="!canRedo" :title="canRedo ? `重做：${redoLabel}` : '暂无可重做操作'" @click="emit('redo')">重做</button>
    <button type="button" :class="{ 'is-active': batchMode }" @click="emit(batchMode ? 'exitBatch' : 'enterBatch')">{{ batchMode ? '退出批量' : '批量选择' }}</button>
    <button type="button" :disabled="!$props.count" @click="emit('sort')">按时间排序</button>
    <button type="button" @click="emit('marker')">末尾加进战标记</button>
    <AxisBatchBar v-if="batchMode" :selected-count="selectedCount" :all-selected="allSelected" :has-selection="hasSelection" :count="$props.count"
      @select-all="emit('selectAll', !allSelected)" @invert="emit('invert')" @remove="emit('removeSelected')" @remove-range="emit('removeRange', $event)" @exit="emit('exitBatch')" />
    <details v-if="$props.count">
      <summary>段落复制</summary>
      <form class="axis-range" @submit.prevent="emit('copySegment', from, to, copies, gap)">
        <label>起始步<input v-model.number="from" type="number" min="1" :max="$props.count" required></label>
        <label>结束步<input v-model.number="to" type="number" :min="from" :max="$props.count" required></label>
        <label>总份数<input v-model.number="copies" type="number" min="2" max="50" required></label>
        <label>间隔（秒）<input v-model.number="gap" type="number" min="0" step="any" required></label>
        <button type="submit">复制</button>
      </form>
      <AxisTimingBar :timing="timing" :ideal-end="idealEnd" :rows="currentRows" :copying="copying" @apply="emit('applyTiming', $event)" @copy-loop="emit('copyLoop', $event)" @delete-segment="emit('deleteSegment', $event)" />
    </details>
  </div>
</template>

<style scoped>
.axis-toolbar button.is-active { color: var(--background); background: var(--accent); border-color: var(--accent); }
.axis-toolbar :deep(.axis-batch-bar) { flex-basis: 100%; }
</style>
