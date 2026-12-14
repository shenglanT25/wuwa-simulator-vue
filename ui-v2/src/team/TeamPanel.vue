<script setup>
import CharSlotCard from './CharSlotCard.vue'
import EchoLoadoutDialog from './EchoLoadoutDialog.vue'
defineProps({ members: Array, catalog: Object, applyEcho: Function })
const emit = defineEmits(['character', 'loadout'])
</script>

<template>
  <aside class="team-panel" aria-label="队伍配置">
    <h2>队伍配置</h2>
    <slot />
    <CharSlotCard v-for="member in members" :key="member.slot" v-bind="{ member, members, catalog }"
      @character="(...args) => emit('character', ...args)" @loadout="(...args) => emit('loadout', ...args)">
      <EchoLoadoutDialog :key="member.key" :member="member" :catalog="catalog" :options="catalog.echo" :apply="applyEcho" />
    </CharSlotCard>
  </aside>
</template>
