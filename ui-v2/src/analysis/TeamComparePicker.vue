<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ candidates: { type: Array, default: () => [] }, selected: { type: Array, default: () => [] },
  descriptions: { type: Array, default: () => [] } })
const emit = defineEmits(['toggle', 'all', 'clear'])
const search = ref('')
const source = ref('all')
const query = computed(() => search.value.trim().toLocaleLowerCase('zh-CN'))
const filtered = computed(() => props.candidates.filter(candidate => (source.value === 'all' || candidate.source === source.value)
  && (!query.value || String(candidate.name).toLocaleLowerCase('zh-CN').includes(query.value))))
const isSelected = key => props.selected.includes(key)
const variantCount = key => props.descriptions.find(item => item.teamKey === key)?.variantCount
const configStatus = key => isSelected(key) ? `${variantCount(key) ?? 0} 个变体 · 独立配置` : '独立配置（选中后可编辑）'
</script>

<template>
  <section class="team-compare-picker" aria-label="多轴对比队伍选择">
    <div class="team-compare-picker-head">
      <div>
        <h3>选择队伍</h3>
        <p class="team-compare-note">候选来自已核验轴、待核验轴、自建轴与当前草稿；默认只勾选当前草稿，可自行加选。每支队伍独立配置固定／变化属性。</p>
      </div>
      <span class="team-compare-status">已选 {{ selected.length }} / {{ candidates.length }}</span>
    </div>
    <div class="team-compare-picker-controls">
      <label>搜索名称<input v-model="search" type="search" placeholder="预设、方案或当前草稿" /></label>
      <label>来源
        <select v-model="source"><option value="all">全部</option><option value="preset">已核验/待核验</option><option value="plan">自建轴</option><option value="draft">当前草稿</option></select>
      </label>
      <button type="button" @click="emit('all', filtered.map(candidate => candidate.key))">全选</button>
      <button type="button" @click="emit('clear')">清空</button>
    </div>
    <ul v-if="filtered.length" class="team-compare-team-list">
      <li v-for="candidate in filtered" :key="candidate.key" :data-team-compare-candidate="candidate.key">
        <label>
          <input type="checkbox" :checked="isSelected(candidate.key)" @change="emit('toggle', candidate.key)" />
          <strong>{{ candidate.name }}</strong>
          <span class="team-compare-muted">{{ candidate.sourceLabel }} · {{ candidate.team }}</span>
          <span class="team-compare-config-status" :data-config-status="candidate.key">{{ configStatus(candidate.key) }}</span>
        </label>
      </li>
    </ul>
    <p v-else class="team-compare-status">没有符合当前搜索／来源条件的队伍。</p>
  </section>
</template>