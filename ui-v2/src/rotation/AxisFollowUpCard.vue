<script setup>
defineProps({ item: Object, names: Map })
const emit = defineEmits(['open'])
import { formatDamage } from '../format/damage.js'
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
</script>

<template>
  <li class="rotation-followup" :class="{ 'is-unknown': item.kind === 'unknown' }"
    :data-followup="item.hit?.idx" :data-unknown="item.group?.second"
    :data-order-group="item.orderGroup" :data-order-edge="item.orderEdge">
    <button type="button" class="followup-open" @click="emit('open', item)">
      <span class="followup-time">{{ format.format(item.kind === 'unknown' ? item.group.second : item.hit.t) }} 秒</span>
      <span class="followup-name">
        <template v-if="item.kind === 'unknown'">来源未确认 · {{ item.group.hits.length }} 笔</template>
        <template v-else>{{ names.get(item.hit.chr) ?? item.hit.chr }} · {{ item.hit.name || item.hit.code }}</template>
      </span>
      <span class="followup-damage">{{ formatDamage(item.kind === 'unknown' ? item.group.total : item.hit.dmg) }}</span>
    </button>
  </li>
</template>