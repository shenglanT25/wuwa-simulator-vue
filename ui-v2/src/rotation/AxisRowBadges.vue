<script setup>
import { rowStatusBadges } from './axisRowBadges.js'
defineProps({ row: Object, derivedCount: { type: Number, default: 0 } })
</script>

<template>
  <span v-if="rowStatusBadges(row, derivedCount).length" class="row-badges" aria-label="本行特殊设置">
    <span v-for="badge in rowStatusBadges(row, derivedCount)" :key="badge" class="row-badge" :data-badge="badge">{{ badge }}</span>
  </span>
</template>
