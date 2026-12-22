<script setup>
defineProps({ item: Object, names: Map, batchMode: Boolean })
const emit = defineEmits(['open'])
import { formatDamage } from '../format/damage.js'
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
</script>

<template>
  <tr class="rotation-followup" :class="{ 'is-unknown': item.kind === 'unknown' }"
    :data-followup="item.hit?.idx" :data-unknown="item.group?.second"
    :data-order-group="item.orderGroup" :data-order-edge="item.orderEdge" @click="emit('open', item)">
    <td v-if="batchMode" class="batch-select" aria-label="派生行不可选择"></td>
    <td></td>
    <td>{{ format.format(item.kind === 'unknown' ? item.group.second : item.hit.t) }}</td>
    <td colspan="2">
      <button type="button" class="followup-open" @click.stop="emit('open', item)">
        <template v-if="item.kind === 'unknown'">来源未确认 · {{ item.group.hits.length }} 笔</template>
        <template v-else>{{ names.get(item.hit.chr) ?? item.hit.chr }} · {{ item.hit.name || item.hit.code }}</template>
      </button>
    </td>
    <td class="row-status"><small>{{ item.kind === 'auto' ? '自动' : item.kind === 'attach' ? '追加' : '未归属' }}</small></td>
    <td></td>
    <td class="row-direct">{{ formatDamage(item.kind === 'unknown' ? item.group.total : item.hit.dmg) }}</td>
    <td></td>
  </tr>
</template>