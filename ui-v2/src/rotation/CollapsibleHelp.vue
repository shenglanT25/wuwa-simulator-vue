<script setup>
import { ref } from 'vue'
defineProps({ label: { type: String, default: '功能说明' } })
const open = ref(false)
</script>

<template>
  <div class="collapsible-help">
    <button type="button" class="feature-help-toggle" :aria-expanded="open" @click="open = !open">
      {{ open ? '收起说明' : label }}
    </button>
    <div v-if="open" class="feature-help-body"><slot /></div>
  </div>
</template>

<style scoped>
.collapsible-help { margin: 0 0 .45rem; }
.feature-help-toggle {
  padding: .16rem .5rem;
  color: var(--muted);
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 999px;
  font-size: .74rem;
  line-height: 1.35;
}
.feature-help-toggle:hover, .feature-help-toggle[aria-expanded=true] { color: var(--accent); border-color: var(--accent); }
.feature-help-body {
  margin-top: .35rem;
  padding: .4rem .55rem;
  color: var(--muted);
  background: var(--background);
  border: 1px solid var(--line);
  border-radius: .35rem;
  font-size: .78rem;
  line-height: 1.65;
}
.feature-help-body :deep(p) { margin: .2rem 0; }
.feature-help-body :deep(b) { color: var(--text); }
</style>
