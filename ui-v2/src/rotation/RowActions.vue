<script setup>
defineProps({ index: Number, count: Number })
const emit = defineEmits(['edit'])
</script>

<template>
  <div class="row-actions" :aria-label="`第 ${index + 1} 步操作`">
    <button type="button" data-action="up" :disabled="index === 0" :aria-label="`上移第 ${index + 1} 步`" title="上移" @click="emit('edit', 'up')">↑</button>
    <button type="button" data-action="down" :disabled="index === count - 1" :aria-label="`下移第 ${index + 1} 步`" title="下移" @click="emit('edit', 'down')">↓</button>
    <button type="button" data-action="copy" :aria-label="`复制第 ${index + 1} 步`" @click="emit('edit', 'copy')">复制</button>
    <button type="button" data-action="delete" :aria-label="`删除第 ${index + 1} 步`" @click="emit('edit', 'delete')">删除</button>
  </div>
</template>
