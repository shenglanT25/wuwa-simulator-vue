<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import TeamMatrixChart from './TeamMatrixChart.vue'
import { buildTeamMatrixAsync, TEAM_MATRIX_METRICS } from './teamMatrix.js'
import { TEAM_MATRIX_COLUMNS, filterTeamMatrix, formatMatrixNumber, matrixPointSelector, matrixRowSelector, rankTeamMatrix, sortTeamMatrix, teamMatrixCsv } from './teamMatrixView.js'
import './teamMatrix.css'

const props = defineProps({ snapshot: Object })
const dialog = ref(null)
const opener = ref(null)
const opened = ref(false)
const variants = ref([])
const loading = ref(false)
const progress = ref({ completed: 0, total: 42 })
const error = ref('')
const metric = ref('practicalDamage')
const memberFilter = ref('all')
const sortColumn = ref('rank')
const sortDirection = ref('asc')
const selectedKey = ref('')
let controller = null
const signature = computed(() => JSON.stringify(props.snapshot?.input ?? null))
const metricInfo = computed(() => TEAM_MATRIX_METRICS.find(item => item.key === metric.value))
const members = computed(() => {
  const map = new Map()
  for (const row of variants.value) map.set(row.memberKey, row.memberName)
  return [...map].map(([key, name]) => ({ key, name }))
})
const tableRows = computed(() => sortTeamMatrix(filterTeamMatrix(rankTeamMatrix(variants.value, metric.value), memberFilter.value), sortColumn.value, sortDirection.value))
const deltaText = value => `${value > 0 ? '+' : ''}${formatMatrixNumber(value)}`

function open() {
  dialog.value.showModal()
  opened.value = true
  dialog.value.scrollTop = 0
}
function closed() {
  opened.value = false
  cancel()
  opener.value?.focus()
}
function cancel() {
  controller?.abort()
  controller = null
  loading.value = false
}
async function start() {
  cancel()
  const run = new AbortController()
  controller = run
  loading.value = true
  error.value = ''
  variants.value = []
  selectedKey.value = ''
  progress.value = { completed: 0, total: 42 }
  try {
    const rows = await buildTeamMatrixAsync(props.snapshot.input, { signal: run.signal,
      onProgress: value => { progress.value = value } })
    if (run.signal.aborted || controller !== run) return
    variants.value = rows
  } catch (cause) {
    if (cause?.name !== 'AbortError') error.value = cause?.message ?? String(cause)
  } finally {
    if (controller === run) { controller = null; loading.value = false }
  }
}
function changeMetric() {
  sortColumn.value = metric.value
  sortDirection.value = 'desc'
}
function changeSort(column) {
  if (sortColumn.value === column) sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  else {
    sortColumn.value = column
    sortDirection.value = ['rank', 'memberName', 'chain', 'weapon'].includes(column) ? 'asc' : 'desc'
  }
}
function selectRow(row) {
  selectedKey.value = row.key
  nextTick(() => {
    if (typeof document === 'undefined') return
    document.querySelector(matrixPointSelector(row.key))?.scrollIntoView({ block: 'nearest', inline: 'center' })
  })
}
async function selectPoint(point) {
  selectedKey.value = point.key
  if (memberFilter.value !== 'all' && memberFilter.value !== point.memberKey) memberFilter.value = 'all'
  await nextTick()
  if (typeof document === 'undefined') return
  const mobile = globalThis.matchMedia?.('(max-width: 720px)').matches ?? false
  document.querySelector(matrixRowSelector(point.key, mobile))?.scrollIntoView({ block: 'nearest' })
}
function exportCsv() {
  const url = URL.createObjectURL(new Blob([teamMatrixCsv(tableRows.value)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '养成对比-当前表格.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
watch(signature, () => {
  cancel()
  variants.value = []
  selectedKey.value = ''
  memberFilter.value = 'all'
  error.value = ''
  progress.value = { completed: 0, total: 42 }
})
onBeforeUnmount(cancel)
</script>

<template>
  <div class="team-matrix">
    <button ref="opener" type="button" aria-haspopup="dialog" @click="open">养成对比</button>
    <dialog ref="dialog" class="team-matrix-dialog" aria-labelledby="team-matrix-title" @close="closed" @click.self="dialog.close()">
      <header class="team-matrix-header">
        <h2 id="team-matrix-title">当前队伍养成对比</h2>
        <button type="button" autofocus @click="dialog.close()">关闭</button>
      </header>
      <div v-if="opened" class="team-matrix-body">
        <p class="team-matrix-note">只枚举当前队伍每人的共鸣链 0–6 与武器阶 1/5；每次仅改变一人，其他两人、目标和输出轴保持当前配置。</p>
        <div class="team-matrix-controls">
          <label>图表指标<select v-model="metric" @change="changeMetric"><option v-for="item in TEAM_MATRIX_METRICS" :key="item.key" :value="item.key">{{ item.label }}</option></select></label>
          <button type="button" :disabled="loading" @click="start">{{ loading ? '正在计算…' : '开始计算' }}</button>
          <button v-if="loading" type="button" @click="cancel">取消</button>
        </div>
        <p v-if="loading" class="team-matrix-status" role="status">正在计算 {{ progress.completed }}/{{ progress.total }} · {{ progress.current ?? '准备中' }}</p>
        <progress v-if="loading" max="42" :value="progress.completed" aria-label="养成对比计算进度" />
        <p v-if="error" class="team-matrix-error" role="alert">{{ error }}</p>
        <template v-if="variants.length">
          <TeamMatrixChart :variants="variants" :metric="metric" :metric-label="metricInfo.label" :selected-key="selectedKey" @select="selectPoint" />
          <div class="team-matrix-actions">
            <label>角色筛选<select v-model="memberFilter"><option value="all">全部角色</option><option v-for="member in members" :key="member.key" :value="member.key">{{ member.name }}</option></select></label>
            <span class="team-matrix-status">当前表格 {{ tableRows.length }} 行</span>
            <button type="button" @click="exportCsv">导出当前表格 CSV</button>
          </div>
          <div class="team-matrix-table-wrap">
            <table class="team-matrix-table">
              <thead><tr><th v-for="column in TEAM_MATRIX_COLUMNS" :key="column.key" :aria-sort="sortColumn === column.key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'"><button type="button" @click="changeSort(column.key)">{{ column.label }}{{ sortColumn === column.key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : '' }}</button></th></tr></thead>
              <tbody><tr v-for="row in tableRows" :key="row.key" :data-team-matrix-row="row.key" :class="{ selected: selectedKey === row.key }" tabindex="0" @click="selectRow(row)" @keydown.enter="selectRow(row)"><td>{{ row.rank }}</td><td>{{ row.memberName }}</td><td>{{ row.chain }}</td><td>{{ row.weapon }}</td><td v-for="item in TEAM_MATRIX_METRICS" :key="item.key">{{ formatMatrixNumber(row[item.key]) }}</td><td>{{ formatMatrixNumber(row.overtimeDamage) }}</td><td>{{ deltaText(row.baselineDelta) }}</td></tr></tbody>
            </table>
          </div>
          <ul class="team-matrix-cards"><li v-for="row in tableRows" :key="row.key" :data-team-matrix-row="row.key" :class="{ selected: selectedKey === row.key }" tabindex="0" @click="selectRow(row)" @keydown.enter="selectRow(row)"><strong>#{{ row.rank }} · {{ row.memberName }} · {{ row.chain }} 链 · {{ row.weapon }} 阶</strong><dl><div v-for="item in TEAM_MATRIX_METRICS" :key="item.key"><dt>{{ item.label }}</dt><dd>{{ formatMatrixNumber(row[item.key]) }}</dd></div></dl><p class="team-matrix-card-detail">超时总伤 {{ formatMatrixNumber(row.overtimeDamage) }} · 相对基准 {{ deltaText(row.baselineDelta) }}</p></li></ul>
        </template>
        <p v-else-if="!loading && !error" class="team-matrix-status">选择指标后点「开始计算」，生成 42 条变体。</p>
      </div>
    </dialog>
  </div>
</template>
