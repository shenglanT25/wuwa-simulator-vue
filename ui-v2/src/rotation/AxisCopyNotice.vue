<script setup>
defineProps({ notice: String })
const emit = defineEmits(['undo'])
</script>

<template>
  <div v-if="notice" class="axis-copy-notice" role="status" aria-live="polite">
    <span>{{ notice }}</span>
    <button type="button" @click="emit('undo')">撤回本次复制</button>
  </div>
</template>

<style scoped>
.axis-copy-notice { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem .65rem; margin: 0 0 .5rem; padding: .4rem .6rem; color: var(--accent); background: var(--surface); border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--line)); border-radius: .4rem; font-size: .82rem; }
.axis-copy-notice span { flex: 1 1 16rem; min-width: 0; }
.axis-copy-notice button { flex: none; padding: .2rem .5rem; color: var(--accent); background: transparent; border: 1px solid var(--accent); border-radius: .3rem; cursor: pointer; }
</style>
