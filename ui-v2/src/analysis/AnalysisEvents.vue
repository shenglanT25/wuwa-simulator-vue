<script setup>
import { computed, ref, watch } from 'vue'
import { formatDamage, formatTime } from './axisAnalysis.js'
import { analysisKindLabel } from './analysisLedger.js'

const props = defineProps({ records: Array, selected: String, ledger: Boolean, fixedHeight: Boolean, label: { type: String, default: '伤害明细' } })
const emit = defineEmits(['select'])
const kind = ref('step'), query = ref(''), sort = ref('time'), page = ref(0)
const pageSize = 50
const records = computed(() => {
  const term = query.value.trim().toLocaleLowerCase('zh-CN')
  const step = /^(?:第\s*)?(\d+)\s*步?$/.exec(term)
  const entries = (props.records ?? []).filter(item => (!props.ledger || kind.value === 'all'
    || (kind.value === 'derived' ? ['auto', 'attach', 'derived'].includes(item.kind) : item.kind === kind.value))
    && (!term || (step ? item.rowIndex === Number(step[1]) - 1 : `${item.actorName} ${item.name}`.toLocaleLowerCase('zh-CN').includes(term))))
  return sort.value === 'damage' ? entries.slice().sort((a, b) => (b.damage ?? -Infinity) - (a.damage ?? -Infinity)) : entries
})
const visible = computed(() => records.value.slice(page.value * pageSize, (page.value + 1) * pageSize))
watch(records, () => { page.value = 0 })
const stepText = item => Number.isInteger(item.rowIndex) ? `第 ${item.rowIndex + 1} 步` : (item.kind === 'effect' ? (String(item.attribution?.kind || '').startsWith('dot') ? '持续效应' : '触发步骤未记录') : '归属未记录')
</script>

<template>
  <section class="analysis-events" :class="{ 'is-fixed-height': fixedHeight }" :aria-label="label">
    <div v-if="ledger" class="analysis-toolbar">
      <label>记录<select v-model="kind">
        <option value="all">全部记录</option><option value="step">轴步（含事件）</option><option value="hit">直接命中</option>
        <option value="derived">派生／追加命中</option><option value="effect">异常效应</option>
      </select></label>
      <label>查找<input v-model="query" type="search" placeholder="角色、技能或步号" /></label>
      <label>排序<select v-model="sort"><option value="time">按时间</option><option value="damage">按伤害降序</option></select></label>
    </div>
    <p v-if="!records.length" class="analysis-empty">当前筛选下没有记录。</p>
    <div v-else class="analysis-table-scroll">
      <table>
        <thead><tr><th scope="col">秒</th><th scope="col">角色与动作</th><th scope="col">步骤</th><th scope="col">伤害</th></tr></thead>
        <tbody><tr v-for="item in visible" :key="item.key" :class="{ 'analysis-selected-row': selected === item.key }" :data-analysis-record="item.key">
          <td>{{ item.t == null ? '—' : formatTime(item.t) }}</td>
          <td><button type="button" class="analysis-text-button" :aria-pressed="selected === item.key" @click="emit('select', item)">{{ item.actorName }} · {{ item.name }}</button><small>{{ analysisKindLabel[item.kind] }}</small></td>
          <td>{{ stepText(item) }}</td><td>{{ item.damage == null ? '—' : formatDamage(item.damage) }}</td>
        </tr></tbody>
      </table>
    </div>
    <div v-if="records.length > pageSize" class="analysis-pagination">
      <button type="button" :disabled="page === 0" @click="page--">上一页</button>
      <span role="status">第 {{ page + 1 }} / {{ Math.ceil(records.length / pageSize) }} 页 · {{ records.length }} 条</span>
      <button type="button" :disabled="(page + 1) * pageSize >= records.length" @click="page++">下一页</button>
    </div>
  </section>
</template>
