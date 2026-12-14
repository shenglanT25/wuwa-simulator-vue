<script setup>
import { ref } from 'vue'

const props = defineProps({
  canInstall: Boolean,
  updateReady: Boolean,
  install: Function,
  update: Function,
})
const emit = defineEmits(['installed', 'updated', 'error'])
const busy = ref(false)

async function run(action, doneEvent) {
  if (busy.value) return
  busy.value = true
  try {
    await action()
    emit(doneEvent)
  } catch (cause) {
    emit('error', cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="props.canInstall || props.updateReady" class="pwa-controls" role="status" aria-live="polite">
    <button v-if="props.canInstall" type="button" :disabled="busy"
      @click="run(props.install, 'installed')">添加到桌面</button>
    <button v-if="props.updateReady" type="button" :disabled="busy"
      @click="run(props.update, 'updated')">发现新版本，立即更新</button>
  </div>
</template>

<style scoped>
.pwa-controls { display: contents; }
.pwa-controls button { border-color: var(--accent); color: var(--accent); }
</style>
