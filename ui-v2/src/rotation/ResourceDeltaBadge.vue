<script setup>
defineProps({ deltas: { type: Array, default: () => [] } })
</script>

<template>
  <span v-if="deltas.length" class="resource-delta-badges" aria-label="本行资源变化">
    <span v-for="item in deltas" :key="`${item.actor}:${item.key}`" class="resource-delta" :class="`is-${item.mode}-${item.direction}`"
      :data-resource-delta="item.key" :data-resource-mode="item.mode" :data-resource-direction="item.direction"
      :title="`${item.actor} · ${item.label}：${item.before} → ${item.after}`">{{ item.label }} · {{ item.badge }}</span>
  </span>
</template>

<style scoped>
.resource-delta-badges { display: inline-flex; flex-wrap: wrap; gap: .2rem; margin-inline-start: .3rem; }
.resource-delta { padding: .05rem .28rem; border: 1px solid currentColor; border-radius: .25rem; font-size: .68rem; line-height: 1.35; white-space: nowrap; }
.is-auto-gain { color: var(--success); }
.is-auto-consume { color: var(--danger); }
.is-manual-gain { color: var(--info); }
.is-manual-consume { color: var(--warning); }
</style>
