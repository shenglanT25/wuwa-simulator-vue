<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import CalculationSettings from '../calculation/CalculationSettings.vue'

const props = defineProps({ snapshot: Object, catalog: Object, applySettings: Function, error: String })
const emit = defineEmits(['switch'])
const drawer = ref(null)
const trigger = ref(null)
const opened = ref(false)
const failed = ref(false)
let desktop

function open() {
  failed.value = false
  opened.value = true
  drawer.value.showModal()
  drawer.value.scrollTop = 0
}
function closed() {
  opened.value = false
  if (!desktop?.matches) trigger.value?.focus()
}
function apply(settings) {
  failed.value = !props.applySettings(settings)
  if (!failed.value) drawer.value.close()
}
function closeOnDesktop(event) {
  if (event.matches && drawer.value?.open) drawer.value.close()
}
onMounted(() => {
  desktop = matchMedia('(min-width: 1024px)')
  desktop.addEventListener('change', closeOnDesktop)
})
onUnmounted(() => desktop?.removeEventListener('change', closeOnDesktop))
</script>

<template>
  <div class="mobile-team mobile-target-entry">
    <button ref="trigger" type="button" aria-haspopup="dialog" @click="open">目标设置</button>
    <dialog ref="drawer" class="mobile-drawer mobile-target-drawer" aria-labelledby="mobile-target-title" @close="closed">
      <header class="drawer-header">
        <h2 id="mobile-target-title">目标设置</h2>
        <button type="button" autofocus @click="drawer.close()">关闭</button>
      </header>
      <p v-if="failed" class="app-error" role="alert">{{ error }}</p>
      <CalculationSettings v-if="opened" :snapshot="snapshot" :catalog="catalog" expanded @apply="apply" @switch="emit('switch', $event)" />
    </dialog>
  </div>
</template>

<style scoped>
.mobile-target-entry { margin-block: .5rem; }
.mobile-target-entry > button { min-height: 40px; }
.mobile-target-drawer { height: 80dvh; max-height: 80dvh; overscroll-behavior: contain; }
</style>
