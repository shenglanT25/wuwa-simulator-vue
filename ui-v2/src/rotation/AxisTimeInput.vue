<script setup>
const props = defineProps({ time: Number, step: Number })
const emit = defineEmits(['commit'])

function commit(event) {
  const input = event.currentTarget
  const value = input.valueAsNumber
  input.value = props.time
  if (Number.isFinite(value) && value >= 0 && value !== props.time) emit('commit', value)
}

function cancel(event) {
  event.currentTarget.value = props.time
}
</script>

<template>
  <input class="axis-field" type="number" min="0" step="any" inputmode="decimal" :value="time"
    :aria-label="`第 ${step} 步时间（秒）`" @change="commit"
    @keydown.enter.prevent="!$event.isComposing && commit($event)" @keydown.esc.stop.prevent="cancel">
</template>
