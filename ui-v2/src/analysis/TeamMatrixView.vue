<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import TeamMatrixChart from './TeamMatrixChart.vue'
import TeamMatrixConfig from './TeamMatrixConfig.vue'
import { buildTeamMatrixAsync, TEAM_MATRIX_METRICS } from './teamMatrix.js'
import { formatMatrixWeapon, getDefaultTeamMatrixConfig, getTeamMatrixAttributes, getTeamMatrixPlan, TEAM_MATRIX_CHAINS } from './teamMatrixConfig.js'
import { TEAM_MATRIX_COLUMNS, filterTeamMatrix, formatMatrixCell, formatMatrixNumber, matrixPointSelector, matrixRowSelector, rankTeamMatrix, sortTeamMatrix, teamMatrixCsv } from './teamMatrixView.js'
import './teamMatrix.css'

const props = defineProps({ snapshot: Object, autoOpen: Boolean, embedded: Boolean })
const dialog = ref(null)
const opener = ref(null)
const opened = ref(false)
const variants = ref([])
const loading = ref(false)
const progress = ref({ completed: 0, total: 0 })
const error = ref('')
const metric = ref('practicalDamage')
const memberFilter = ref('all')
const sortColumn = ref('rank')
const sortDirection = ref('asc')
const selectedKey = ref('')
const fixed = ref({})
const chainValues = ref({})
let controller = null
const signature = computed(() => JSON.stringify(props.snapshot?.input ?? null))
const attributes = computed(() => {
  try { return props.snapshot?.input ? getTeamMatrixAttributes(props.snapshot.input) : [] } catch { return [] }
})
const members = computed(() => attributes.value.filter(attr => attr.type === 'chain'))
const metricInfo = computed(() => TEAM_MATRIX_METRICS.find(item => item.key === metric.value) ?? TEAM_MATRIX_METRICS[0])
const plan = computed(() => {
  try {
    if (!props.snapshot?.input) return { valid: false, error: '当前没有可计算的队伍输入', count: 0 }
    const value = getTeamMatrixPlan(props.snapshot.input, { fixed: fixed.value, chainValues: chainValues.value })
    return { ...value, valid: true, error: '' }
  } catch (cause) { return { valid: false, error: cause?.message ?? String(cause), count: 0 } }
})
const tableRows = computed(() => sortTeamMatrix(filterTeamMatrix(rankTeamMatrix(variants.value, metric.value), memberFilter.value), sortColumn.value, sortDirection.value))
const deltaText = value => `${value > 0 ? '+' : ''}${formatMatrixNumber(value)}`

function resetConfig() {
  const value = props.snapshot?.input ? getDefaultTeamMatrixConfig(props.snapshot.input) : { fixed: {}, chainValues: {} }
  fixed.value = value.fixed
  chainValues.value = value.chainValues
}
function toggleFixed(attr) {
  const next = { ...fixed.value }
  if (next[attr.id] !== undefined) delete next[attr.id]
  else next[attr.id] = attr.current
  fixed.value = next
  if (attr.type === 'chain') chainValues.value = { ...chainValues.value, [attr.id]: [...TEAM_MATRIX_CHAINS] }
}
function setFixed(id, value) { fixed.value = { ...fixed.value, [id]: value } }
function toggleChain(attr, value) {
  const current = chainValues.value[attr.id] ?? TEAM_MATRIX_CHAINS
  const next = current.includes(value) ? current.filter(item => item !== value) : [...current, value].sort((a, b) => a - b)
  if (next.length) chainValues.value = { ...chainValues.value, [attr.id]: next }
}
function open() {
  if (props.embedded) { opened.value = true; return }
  dialog.value.showModal()
  opened.value = true
  dialog.value.scrollTop = 0
}
function closed() { opened.value = false; cancel(); opener.value?.focus() }
function cancel() { controller?.abort(); controller = null; loading.value = false }
async function start() {
  if (!plan.value.valid) return
  cancel()
  const run = new AbortController()
  controller = run
  loading.value = true
  error.value = ''
  variants.value = []
  selectedKey.value = ''
  memberFilter.value = 'all'
  progress.value = { completed: 0, total: plan.value.count }
  try {
    const rows = await buildTeamMatrixAsync(props.snapshot.input, { fixed: plan.value.fixed, chainValues: plan.value.chainValues }, {
      signal: run.signal, onProgress: value => { progress.value = value },
    })
    if (run.signal.aborted || controller !== run) return
    variants.value = rows
  } catch (cause) {
    if (cause?.name !== 'AbortError') error.value = cause?.message ?? String(cause)
  } finally { if (controller === run) { controller = null; loading.value = false } }
}
function changeMetric() { sortColumn.value = metric.value; sortDirection.value = 'desc' }
function changeSort(column) {
  if (sortColumn.value === column) sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  else { sortColumn.value = column; sortDirection.value = ['rank', 'memberName', 'mainChain', 'mainWeapon', 'sub1Chain', 'sub1Weapon', 'sub2Chain', 'sub2Weapon'].includes(column) ? 'asc' : 'desc' }
}
function selectRow(row) {
  selectedKey.value = row.key
  nextTick(() => { if (typeof document !== 'undefined') document.querySelector(matrixPointSelector(row.key))?.scrollIntoView({ block: 'nearest', inline: 'center' }) })
}
async function selectPoint(point) {
  selectedKey.value = point.key
  if (memberFilter.value !== 'all' && !point.memberKeys.includes(memberFilter.value)) memberFilter.value = 'all'
  await nextTick()
  if (typeof document === 'undefined') return
  const mobile = globalThis.matchMedia?.('(max-width: 720px)').matches ?? false
  document.querySelector(matrixRowSelector(point.key, mobile))?.scrollIntoView({ block: 'nearest' })
}
function exportCsv() {
  const url = URL.createObjectURL(new Blob([teamMatrixCsv(tableRows.value)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url; link.download = '养成对比-当前表格.csv'; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
watch([fixed, chainValues], () => {
  cancel(); variants.value = []; selectedKey.value = ''; error.value = ''
  progress.value = { completed: 0, total: plan.value.count }
}, { deep: true })
watch(signature, () => {
  cancel(); variants.value = []; selectedKey.value = ''; memberFilter.value = 'all'; error.value = ''
  progress.value = { completed: 0, total: 0 }; resetConfig()
}, { immediate: true })
onMounted(() => {
  if (props.embedded) { opened.value = true; return }
  if (props.autoOpen && !opened.value) open()
})
onBeforeUnmount(cancel)
</script>

<template>
  <div class="team-matrix" :class="{ 'is-embedded': embedded }">
    <button v-if="!embedded" ref="opener" type="button" aria-haspopup="dialog" @click="open">养成对比</button>
    <dialog ref="dialog" class="team-matrix-dialog" :class="{ 'is-embedded': embedded }" :open="embedded || undefined"
      aria-labelledby="team-matrix-title" @close="closed" @click.self="embedded ? null : dialog.close()">
      <header class="team-matrix-header"><h2 id="team-matrix-title">当前队伍养成对比</h2><button v-if="!embedded" type="button" autofocus @click="dialog.close()">关闭</button></header>
      <div v-if="opened || embedded" class="team-matrix-body">
        <TeamMatrixConfig :attributes="attributes" :fixed="fixed" :chain-values="chainValues" :disabled="loading" @toggle-fixed="toggleFixed" @set-fixed="setFixed" @toggle-chain="toggleChain" @reset="resetConfig" />
        <div class="team-matrix-controls">
          <label>图表指标<select v-model="metric" @change="changeMetric"><option v-for="item in TEAM_MATRIX_METRICS" :key="item.key" :value="item.key">{{ item.label }}</option></select></label>
          <button type="button" :disabled="loading || !plan.valid" @click="start">{{ loading ? '正在计算…' : '开始计算' }}</button>
          <button v-if="loading" type="button" @click="cancel">取消</button>
        </div>
        <p v-if="plan.valid" class="team-matrix-status">定量 {{ plan.fixedCount }} 个 · 变化 {{ 6 - plan.fixedCount }} 个 · 组合数 <strong>{{ plan.count }}</strong>{{ plan.customChain ? ' · 已自定义链值' : '' }}</p>
        <p v-if="plan.valid && plan.count > 100" class="team-matrix-warning" role="status">组合数较多；图表将横向扩展以保持点距与可点击性。如计算过慢，可增加定量或收窄变化链值。</p>
        <p v-if="!plan.valid" class="team-matrix-error" role="alert">{{ plan.error }}</p>
        <p v-if="loading" class="team-matrix-status" role="status">正在计算 {{ progress.completed }}/{{ progress.total }} · {{ progress.current ?? '准备中' }}</p>
        <progress v-if="loading" :max="progress.total || 1" :value="progress.completed" aria-label="养成对比计算进度" />
        <p v-if="error" class="team-matrix-error" role="alert">{{ error }}</p>
        <template v-if="variants.length">
          <TeamMatrixChart :variants="variants" :metric="metric" :metric-label="metricInfo.label" :selected-key="selectedKey" @select="selectPoint" />
          <div class="team-matrix-actions">
            <label>角色筛选<select v-model="memberFilter"><option value="all">全部角色</option><option v-for="member in members" :key="member.memberKey" :value="member.memberKey">{{ member.memberName }}</option></select></label>
            <span class="team-matrix-status">当前表格 {{ tableRows.length }} 行</span>
            <button type="button" @click="exportCsv">导出当前表格 CSV</button>
          </div>
          <div class="team-matrix-table-wrap">
            <table class="team-matrix-table">
              <thead><tr><th v-for="column in TEAM_MATRIX_COLUMNS" :key="column.key" :aria-sort="sortColumn === column.key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'"><button type="button" @click="changeSort(column.key)">{{ column.label }}{{ sortColumn === column.key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : '' }}</button></th></tr></thead>
              <tbody><tr v-for="row in tableRows" :key="row.key" :data-team-matrix-row="row.key" :class="{ selected: selectedKey === row.key }" tabindex="0" @click="selectRow(row)" @keydown.enter="selectRow(row)"><td v-for="column in TEAM_MATRIX_COLUMNS" :key="column.key">{{ formatMatrixCell(row, column) }}</td></tr></tbody>
            </table>
          </div>
          <ul class="team-matrix-cards"><li v-for="row in tableRows" :key="row.key" :data-team-matrix-row="row.key" :class="{ selected: selectedKey === row.key }" tabindex="0" @click="selectRow(row)" @keydown.enter="selectRow(row)"><strong>#{{ row.rank }} · {{ row.memberName }}</strong><p class="team-matrix-card-config">主C {{ row.mainChain }}链/{{ formatMatrixWeapon(row.mainWeapon) }} · 1号副C {{ row.sub1Chain }}链/{{ formatMatrixWeapon(row.sub1Weapon) }} · 2号副C {{ row.sub2Chain }}链/{{ formatMatrixWeapon(row.sub2Weapon) }}</p><dl><div v-for="item in TEAM_MATRIX_METRICS" :key="item.key"><dt>{{ item.label }}</dt><dd>{{ formatMatrixNumber(row[item.key]) }}</dd></div></dl><p class="team-matrix-card-detail">超时总伤 {{ formatMatrixNumber(row.overtimeDamage) }} · 相对基准 {{ deltaText(row.baselineDelta) }}</p></li></ul>
        </template>
        <p v-else-if="!loading && !error && plan.valid" class="team-matrix-status">配置有效，点「开始计算」生成 {{ plan.count }} 条变体。</p>
      </div>
    </dialog>
  </div>
</template>
