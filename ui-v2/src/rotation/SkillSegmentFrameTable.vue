<script setup>
import { SEGMENT_FRAME_FIELDS } from './skillSegmentFrameFields.js'

defineProps({
  steps: Array,
  coopSet: Set,
  multiplier: Function,
})
const emit = defineEmits(['update-name', 'update-frame'])
</script>

<template>
  <div class="seg-frame-table-wrap">
    <table class="seg-frame-table">
      <thead>
        <tr>
          <th>段号</th>
          <th>段名称<small class="seg-frame-key">name</small></th>
          <th>倍率段<small class="seg-frame-key">hit</small></th>
          <th>技能倍率</th>
          <th v-for="item in SEGMENT_FRAME_FIELDS" :key="item.field">{{ item.label }}<small class="seg-frame-key">{{ item.key }}</small></th>
          <th>协同段</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(step, index) in steps" :key="index" :data-seg-step="index">
          <td>{{ index + 1 }}</td>
          <td><input type="text" :value="step.name" @input="emit('update-name', index, $event.target.value)"></td>
          <td class="seg-frame-readonly" data-seg-hit>{{ step.hit }}</td>
          <td class="seg-frame-readonly" data-seg-mult>{{ multiplier(step) }}</td>
          <td v-for="item in SEGMENT_FRAME_FIELDS" :key="item.field">
            <input type="number" min="0" step="1" :value="step[item.field]" @change="emit('update-frame', index, item.field, $event.target.value)">
          </td>
          <td class="seg-frame-readonly" data-seg-coop>{{ coopSet.has(step.hit) ? '协同' : '' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.seg-frame-table-wrap { margin-block: .5rem; overflow-x: auto; }
.seg-frame-table { width: 100%; min-width: 960px; border-collapse: collapse; font-size: .8rem; }
.seg-frame-table th, .seg-frame-table td { padding: .35rem .4rem; border: 1px solid var(--line); text-align: start; vertical-align: top; }
.seg-frame-table th { min-width: 4.5rem; }
.seg-frame-table th:nth-child(2), .seg-frame-table td:nth-child(2) { min-width: 8rem; }
.seg-frame-table input { width: 100%; min-width: 4.8rem; box-sizing: border-box; color: inherit; background: var(--background); border: 1px solid var(--line); border-radius: .25rem; }
.seg-frame-table td:nth-child(2) input { min-width: 8rem; }
.seg-frame-readonly { color: var(--muted); }
.seg-frame-key { margin-inline-start: .25rem; font-size: .68rem; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--muted); font-weight: 400; }
@media (max-width: 720px) {
  .seg-frame-table-wrap { display: none; }
}
</style>
