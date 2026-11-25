<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import CharSlotCard from '../team/CharSlotCard.vue'
defineProps({ members: Array, catalog: Object })
const emit = defineEmits(['character', 'loadout'])
const drawer = ref(null)
const activeSlot = ref('')
let opener
let desktop

function closeOnDesktop(event) {
  if (event.matches && drawer.value?.open) drawer.value.close()
}
onMounted(() => {
  desktop = matchMedia('(min-width: 1024px)')
  desktop.addEventListener('change', closeOnDesktop)
})
onUnmounted(() => desktop?.removeEventListener('change', closeOnDesktop))

// 原生模态框负责键盘焦点、背景隔离和 Esc，关闭后回到对应槽位。
function open(slot, event) {
  activeSlot.value = slot
  opener = event.currentTarget
  drawer.value.showModal()
}
function restoreFocus() {
  opener?.focus()
}
</script>

<template>
  <div class="mobile-team">
    <nav class="avatar-nav" aria-label="配置队员">
      <button v-for="member in members" :key="member.slot" type="button" :data-avatar="member.slot"
        :aria-label="'配置' + member.name" aria-haspopup="dialog" @click="open(member.slot, $event)">
        <span class="avatar" aria-hidden="true">{{ member.name.slice(0, 1) }}</span>{{ member.name }}
      </button>
    </nav>
    <dialog ref="drawer" class="mobile-drawer" aria-labelledby="drawer-title" @close="restoreFocus"
      @click.self="drawer.close()">
      <header class="drawer-header">
        <h2 id="drawer-title">队员配置</h2>
        <button type="button" autofocus @click="drawer.close()">关闭</button>
      </header>
      <CharSlotCard v-if="activeSlot" :member="members.find(member => member.slot === activeSlot)"
        v-bind="{ members, catalog }" @character="(...args) => emit('character', ...args)"
        @loadout="(...args) => emit('loadout', ...args)" />
    </dialog>
  </div>
</template>
