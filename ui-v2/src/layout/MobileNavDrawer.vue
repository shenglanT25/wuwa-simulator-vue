<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import CharSlotCard from '../team/CharSlotCard.vue'
import EchoLoadoutDialog from '../team/EchoLoadoutDialog.vue'
const props = defineProps({ members: Array, catalog: Object, applyEcho: Function })
const emit = defineEmits(['character', 'loadout'])
const drawer = ref(null)
const activeSlot = ref('')
const activeMember = computed(() => props.members.find(member => member.slot === activeSlot.value))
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
  activeSlot.value = ''
  if (!desktop?.matches) opener?.focus()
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
        <p class="drawer-sort-hint">角色按属性、武器按拼音分组；未知项排在最后。</p>
      </header>
      <CharSlotCard v-if="activeMember" :member="activeMember"
        v-bind="{ members, catalog }" @character="(...args) => emit('character', ...args)"
        @loadout="(...args) => emit('loadout', ...args)">
        <EchoLoadoutDialog :key="activeMember.key" :member="activeMember" :catalog="catalog" :options="catalog.echo" :apply="applyEcho" />
      </CharSlotCard>
    </dialog>
  </div>
</template>

<style scoped>
.drawer-sort-hint { margin: 0; color: var(--muted); font-size: .78rem; }
</style>
