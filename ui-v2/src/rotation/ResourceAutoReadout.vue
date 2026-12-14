<script setup>
import { computed } from 'vue'

const props = defineProps({ values: Array })
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 4 })
const text = computed(() => (props.values ?? [])
  .filter(([, amount]) => Number.isFinite(amount))
  .map(([label, amount, unit = '点']) => `${label} ${format.format(amount)} ${unit}`)
  .join(' · '))
</script>

<template>
  <small class="resource-auto-readout">{{ text ? `上次自动结算：${text}` : '暂无自动结算记录' }}</small>
</template>

<style scoped>
.resource-auto-readout { color: var(--muted); font-size: .8rem; font-variant-numeric: tabular-nums; }
</style>
