<script setup>
import { computed } from 'vue'
import { rowStatusBadges } from './axisRowBadges.js'

// `anomaly = { items, gen }`：唯一判定（result.resourceAnomalies）里本行那一片，只用来挂徽章，不重判。
const props = defineProps({ row: Object, derivedCount: { type: Number, default: 0 }, anomaly: Object })
const badges = computed(() => rowStatusBadges(props.row, props.derivedCount, props.anomaly))
</script>

<template>
  <span v-if="badges.length" class="row-badges" aria-label="本行特殊设置">
    <span v-for="badge in badges" :key="badge" class="row-badge" :data-badge="badge"
      :title="badge === '起手' ? row.axisStartFields.join('、') : undefined">{{ badge }}</span>
  </span>
</template>