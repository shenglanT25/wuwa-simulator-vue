<script setup>
import { buffCellTitle, buffStates } from './buffRowTracking.js'

defineProps({ entries: Array })
const emit = defineEmits(['locate', 'filter'])
</script>

<template>
  <td class="axis-buff-col">
    <div v-if="entries?.length" class="axis-buff-chips">
      <button v-for="entry in entries.slice(0, 2)" :key="entry.id" type="button" class="axis-buff-chip"
        :data-buff-id="entry.id" :data-source-row-index="entry.sourceRowIdx ?? undefined"
        :title="buffCellTitle(entry)" :aria-label="buffCellTitle(entry)"
        @click.stop="entry.sourceRowIdx == null ? emit('filter', entry.id) : emit('locate', entry.sourceRowIdx)">
        <span v-for="state in entry.states" :key="state" :data-buff-state="state" aria-hidden="true">{{ buffStates[state].mark }}</span>
        <span class="axis-buff-name">{{ entry.name }}</span>
      </button>
      <small v-if="entries.length > 2" class="axis-buff-more" :title="`请在轴表上方按 Buff 筛选，查看本行其它条目：\n${entries.slice(2).map(entry => `${entry.name} · ${entry.id}`).join('\n')}`">+{{ entries.length - 2 }}</small>
    </div>
  </td>
</template>
