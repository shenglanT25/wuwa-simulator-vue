<script setup>
import { computed, nextTick, ref } from 'vue'
import { TEAM_COMPARE_COLUMNS, filterTeamCompare, formatTeamCompareCell, formatTeamCompareNumber, rankTeamCompare, sortTeamCompare, teamCompareCsv, teamCompareRowSelector } from './teamCompareView.js'

const props = defineProps({
  rows: { type: Array, default: () => [] },
  metric: { type: String, default: 'practicalDamage' },
  selectedKey: { type: String, default: '' },
})
const emit = defineEmits(['select'])
const teamFilter = ref('all')
const characterFilter = ref('all')
const sortColumn = ref('rank')
const sortDirection = ref('asc')
const ranked = computed(() => rankTeamCompare(props.rows, props.metric))
const teams = computed(() => {
  const map = new Map()
  for (const row of props.rows) if (!map.has(row.teamKey)) map.set(row.teamKey, row.teamName)
  return [...map].map(([key, name]) => ({ key, name }))
})
const characters = computed(() => {
  const map = new Map()
  for (const row of props.rows) (row.teamMemberKeys ?? []).forEach((key, index) => { if (!map.has(key)) map.set(key, row.teamMemberNames?.[index] ?? key) })
  return [...map].map(([key, name]) => ({ key, name }))
})
const tableRows = computed(() => sortTeamCompare(
  filterTeamCompare(ranked.value, { team: teamFilter.value, character: characterFilter.value }), sortColumn.value, sortDirection.value))
const number = value => formatTeamCompareNumber(value)
const delta = value => `${value > 0 ? '+' : ''}${formatTeamCompareNumber(value)}`
const configText = row => `主C ${row.mainChain}链/${row.mainWeapon}阶 · 1号副C ${row.sub1Chain}链/${row.sub1Weapon}阶 · 2号副C ${row.sub2Chain}链/${row.sub2Weapon}阶`

function changeSort(column) {
  if (sortColumn.value === column) sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  else {
    sortColumn.value = column
    sortDirection.value = ['rank', 'teamName', 'sourceLabel'].includes(column) ? 'asc' : 'desc'
  }
}
// 图表点/汇总行 → 明细行：若当前筛选把目标行藏住，先放开筛选再滚动到可见位置。
function focusRow(key) {
  const row = props.rows.find(item => item.key === key)
  if (!row) return
  if (teamFilter.value !== 'all' && teamFilter.value !== row.teamKey) teamFilter.value = 'all'
  if (characterFilter.value !== 'all' && !(row.teamMemberKeys ?? []).includes(characterFilter.value)) characterFilter.value = 'all'
  emit('select', row)
  nextTick(() => {
    if (typeof document === 'undefined') return
    const mobile = globalThis.matchMedia?.('(max-width: 720px)').matches ?? false
    document.querySelector(teamCompareRowSelector(key, mobile))?.scrollIntoView({ block: 'nearest' })
  })
}
function exportCsv() {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return
  const url = URL.createObjectURL(new Blob([teamCompareCsv(tableRows.value)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '多轴对比-当前表格.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function selectRow(row) { emit('select', row) }
const changeTeamFilter = value => { teamFilter.value = value }
const changeCharacterFilter = value => { characterFilter.value = value }
defineExpose({ focusRow })
</script>

<template>
  <section class="team-compare-detail" aria-label="多轴对比明细">
    <div class="team-compare-actions">
      <label>队伍筛选
        <select :value="teamFilter" @change="changeTeamFilter($event.target.value)">
          <option value="all">全部队伍</option>
          <option v-for="team in teams" :key="team.key" :value="team.key">{{ team.name }}</option>
        </select>
      </label>
      <label>角色筛选
        <select :value="characterFilter" @change="changeCharacterFilter($event.target.value)">
          <option value="all">全部角色</option>
          <option v-for="member in characters" :key="member.key" :value="member.key">{{ member.name }}</option>
        </select>
      </label>
      <span class="team-compare-status">当前表格 {{ tableRows.length }} / {{ rows.length }} 行</span>
      <button type="button" @click="exportCsv">导出当前表格 CSV</button>
    </div>
    <div class="team-compare-table-wrap">
      <table class="team-compare-table">
        <thead>
          <tr><th v-for="column in TEAM_COMPARE_COLUMNS" :key="column.key" :aria-sort="sortColumn === column.key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'"><button type="button" @click="changeSort(column.key)">{{ column.label }}{{ sortColumn === column.key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : '' }}</button></th></tr>
        </thead>
        <tbody>
          <tr v-for="row in tableRows" :key="row.key" :data-team-compare-row="row.key" :class="{ selected: selectedKey === row.key }" tabindex="0" @click="selectRow(row)" @keydown.enter="selectRow(row)">
            <td v-for="column in TEAM_COMPARE_COLUMNS" :key="column.key">{{ formatTeamCompareCell(row, column) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul class="team-compare-cards">
      <li v-for="row in tableRows" :key="row.key" :data-team-compare-card="row.key" :class="{ selected: selectedKey === row.key }" tabindex="0" @click="selectRow(row)" @keydown.enter="selectRow(row)">
        <strong>#{{ row.rank }} · {{ row.teamName }} · 变体 {{ row.variantIndex }}</strong>
        <p class="team-compare-card-config">{{ configText(row) }}</p>
        <dl>
          <div><dt>实战总伤</dt><dd>{{ number(row.practicalDamage) }}</dd></div>
          <div><dt>循环总伤</dt><dd>{{ number(row.loopDamage) }}</dd></div>
          <div><dt>理想总伤</dt><dd>{{ number(row.idealDamage) }}</dd></div>
        </dl>
        <p class="team-compare-card-detail">{{ row.sourceLabel }} · 超时总伤 {{ number(row.overtimeDamage) }} · 相对基准 {{ delta(row.baselineDelta) }}</p>
      </li>
    </ul>
  </section>
</template>