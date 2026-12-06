<script setup>
import { ref } from 'vue'
import AxisTimingBar from './AxisTimingBar.vue'

defineProps({ count: Number, timing: Object, idealEnd: Number })
const emit = defineEmits(['sort', 'marker', 'copySegment', 'applyTiming', 'copyLoop'])
const from = ref(1)
const to = ref(1)
const copies = ref(2)
const gap = ref(0.2)
</script>

<template>
  <div class="axis-toolbar">
    <button type="button" :disabled="!$props.count" @click="emit('sort')">按时间排序</button>
    <button type="button" @click="emit('marker')">末尾加进战标记</button>
    <details v-if="$props.count">
      <summary>段落复制</summary>
      <form class="axis-range" @submit.prevent="emit('copySegment', from, to, copies, gap)">
        <label>起始步<input v-model.number="from" type="number" min="1" :max="$props.count" required></label>
        <label>结束步<input v-model.number="to" type="number" :min="from" :max="$props.count" required></label>
        <label>总份数<input v-model.number="copies" type="number" min="2" max="50" required></label>
        <label>间隔（秒）<input v-model.number="gap" type="number" min="0" step="any" required></label>
        <button type="submit">复制</button>
      </form>
      <AxisTimingBar :timing="timing" :ideal-end="idealEnd" @apply="emit('applyTiming', $event)" @copy-loop="emit('copyLoop', $event)" />
    </details>
  </div>
</template>
