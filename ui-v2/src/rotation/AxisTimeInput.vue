<script setup>
import { computed } from 'vue'
const props = defineProps({
  time: Number, step: Number, displayTime: Number, countdown: Boolean, toActual: Function,
})
const emit = defineEmits(['commit'])
const shownTime = computed(() => Number.isFinite(props.displayTime) ? props.displayTime : props.time)
const label = computed(() => `第 ${props.step} 步${props.countdown ? '剩余时间' : '时间'}（秒）`)

function commit(event) {
  const input = event.currentTarget
  const value = input.valueAsNumber
  input.value = shownTime.value
  if (!Number.isFinite(value) || (!props.countdown && value < 0) || value === shownTime.value) return
  const actual = props.toActual ? props.toActual(value) : value
  if (Number.isFinite(actual) && actual >= 0 && actual !== props.time) emit('commit', actual)
}

function cancel(event) {
  event.currentTarget.value = shownTime.value
}
</script>

<template>
  <input class="axis-field" type="number" :min="countdown ? undefined : 0" step="any" inputmode="decimal" :value="shownTime"
    :aria-label="label" @change="commit"
    @keydown.enter.prevent="!$event.isComposing && commit($event)" @keydown.esc.stop.prevent="cancel">
</template>
