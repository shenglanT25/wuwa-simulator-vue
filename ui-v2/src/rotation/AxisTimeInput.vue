<script setup>
import { computed } from 'vue'
import { formatTimerDisplay, parseTimerInput } from './axisTiming.js'
const props = defineProps({
  time: Number, step: Number, displayTime: Number, countdown: Boolean, toActual: Function,
})
const emit = defineEmits(['commit'])
const shownTime = computed(() => Number.isFinite(props.displayTime) ? props.displayTime : props.time)
const shownText = computed(() => formatTimerDisplay(shownTime.value, props.countdown ? 'countdown' : 'countup') ?? '')
const label = computed(() => `第 ${props.step} 步${props.countdown ? '剩余时间' : '时间'}（秒）`)
const hint = computed(() => props.countdown
  ? '可输入 2:00.0、120 秒或 -0:01.2；Enter 提交，Esc 取消'
  : '可输入 12.3、12.3s 或 12.3 秒；Enter 提交，Esc 取消')

function reset(input) {
  input.value = shownText.value
}

function commit(event) {
  const input = event.currentTarget
  const raw = input.value
  const value = parseTimerInput(raw)
  reset(input)
  if (value === null || (!props.countdown && value < 0) || raw.trim() === shownText.value) return
  const actual = props.toActual ? props.toActual(value) : value
  if (Number.isFinite(actual) && actual >= 0 && actual !== props.time) emit('commit', actual)
}

function cancel(event) {
  reset(event.currentTarget)
}
</script>

<template>
  <input class="axis-field" type="text" :inputmode="countdown ? 'text' : 'decimal'" :value="shownText"
    :aria-label="label" :aria-description="hint" :title="hint" autocomplete="off" spellcheck="false" @change="commit"
    @keydown.enter.prevent="!$event.isComposing && commit($event)" @keydown.esc.stop.prevent="cancel">
</template>
