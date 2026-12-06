<script setup>
defineProps({ selectedCount: Number, allSelected: Boolean, hasSelection: Boolean, count: Number })
const emit = defineEmits(['selectAll', 'invert', 'remove', 'exit'])
</script>

<template>
  <div v-if="count" class="axis-batch-bar" role="group" aria-label="批量选择">
    <span>已选 {{ selectedCount }} 步</span>
    <button type="button" @click="emit('selectAll')">{{ allSelected ? '取消全选' : '全选' }}</button>
    <button type="button" @click="emit('invert')">反选</button>
    <button type="button" :disabled="!hasSelection" @click="emit('remove')">删除所选</button>
    <button type="button" @click="emit('exit')">退出批量</button>
  </div>
</template>

<style scoped>
.axis-batch-bar { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem; margin: -.15rem 0 .5rem; font-size: .82rem; }
.axis-batch-bar span { margin-inline-end: .2rem; color: var(--muted); }
.axis-batch-bar button { padding: .22rem .5rem; color: var(--accent); background: transparent; border: 1px solid var(--line); border-radius: .3rem; cursor: pointer; }
.axis-batch-bar button:disabled { cursor: default; opacity: .45; }
</style>
