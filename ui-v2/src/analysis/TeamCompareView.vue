<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import TeamMatrixChart from './TeamMatrixChart.vue'
import TeamMatrixConfig from './TeamMatrixConfig.vue'
import TeamComparePicker from './TeamComparePicker.vue'
import TeamCompareSummary from './TeamCompareSummary.vue'
import TeamCompareDetail from './TeamCompareDetail.vue'
import { TEAM_MATRIX_METRICS } from './teamMatrix.js'
import { TEAM_MATRIX_CHAINS } from './teamMatrixConfig.js'
import { TEAM_COMPARE_ATTRIBUTES, TEAM_COMPARE_TOP_LIMIT, TEAM_COMPARE_WARN_ROWS, buildTeamCompareAsync, buildTeamComparePreview, defaultTeamCompareConfig } from './teamCompare.js'
import { teamCompareChartSeries, teamComparePointSelector } from './teamCompareView.js'
import { collectRankingCandidates, stableRankingString } from '../ranking/axisRanking.js'
import './teamMatrix.css'
import './teamCompare.css'

const props = defineProps({ catalog: Object, workspace: Object, team: Object, resourceRules: Object, selectTimingSummary: Function, runtime: Object })
const dialog = ref(null)
const opener = ref(null)
const detail = ref(null)
const opened = ref(false)
const candidates = ref([])
const selectedKeys = ref([])
const initialConfig = defaultTeamCompareConfig()
const fixed = ref(initialConfig.fixed)
const chainValues = ref(initialConfig.chainValues)
const metric = ref('practicalDamage')
const showAll = ref(false)
const rows = ref([])
const summaries = ref([])
const errors = ref([])
const loading = ref(false)
const progress = ref({ completed: 0, total: 0, currentTeam: '' })
const error = ref('')
const selectedKey = ref('')
let controller = null
const cache = new Map()

const signature = computed(() => stableRankingString({
  plans: props.workspace?.plans?.value,
  current: props.team?.current?.value?.input,
}))
const metricInfo = computed(() => TEAM_MATRIX_METRICS.find(item => item.key === metric.value) ?? TEAM_MATRIX_METRICS[0])
const selectedCandidates = computed(() => candidates.value.filter(candidate => selectedKeys.value.includes(candidate.key)))
const preview = computed(() => buildTeamComparePreview(candidates.value, selectedKeys.value,
  { fixed: fixed.value, chainValues: chainValues.value }, props.runtime ?? {}))
const chartSeries = computed(() => teamCompareChartSeries(rows.value, summaries.value, metric.value,
  { showAll: showAll.value, limit: TEAM_COMPARE_TOP_LIMIT }))

function refreshCandidates() {
  candidates.value = collectRankingCandidates({
    catalog: props.catalog, workspace: props.workspace, team: props.team,
    resourceRules: props.resourceRules, selectTimingSummaryFn: props.selectTimingSummary,
  })
  const available = new Set(candidates.value.map(candidate => candidate.key))
  selectedKeys.value = selectedKeys.value.filter(key => available.has(key))
  if (!selectedKeys.value.length && available.has('draft:current')) selectedKeys.value = ['draft:current']
}
function clearResults() {
  cancel()
  rows.value = []
  summaries.value = []
  errors.value = []
  selectedKey.value = ''
  error.value = ''
  progress.value = { completed: 0, total: preview.value.total, currentTeam: '' }
}
function open() { refreshCandidates(); dialog.value?.showModal(); opened.value = true; if (dialog.value) dialog.value.scrollTop = 0 }
function closed() { opened.value = false; cancel(); opener.value?.focus() }
function cancel() { controller?.abort(); controller = null; loading.value = false }
function toggleTeam(key) {
  selectedKeys.value = selectedKeys.value.includes(key) ? selectedKeys.value.filter(item => item !== key) : [...selectedKeys.value, key]
  clearResults()
}
function selectAll(keys) {
  const merged = new Set([...selectedKeys.value, ...keys])
  selectedKeys.value = candidates.value.map(candidate => candidate.key).filter(key => merged.has(key))
  clearResults()
}
function clearAll() { selectedKeys.value = []; clearResults() }
function resetConfig() { const next = defaultTeamCompareConfig(); fixed.value = next.fixed; chainValues.value = next.chainValues }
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
  const next = current.includes(value) ? current.filter(item => item !== value) : [...current, value].sort((left, right) => left - right)
  if (next.length) chainValues.value = { ...chainValues.value, [attr.id]: next }
}
async function start() {
  if (!preview.value.valid) return
  clearResults()
  const run = new AbortController()
  controller = run
  loading.value = true
  progress.value = { completed: 0, total: preview.value.total, currentTeam: '' }
  try {
    const result = await buildTeamCompareAsync(selectedCandidates.value, { fixed: fixed.value, chainValues: chainValues.value }, {
      ...(props.runtime ?? {}), cache, signal: run.signal, onProgress: value => { progress.value = value },
    })
    if (run.signal.aborted || controller !== run) return
    rows.value = result.rows
    summaries.value = result.summaries
    errors.value = result.errors
  } catch (cause) {
    if (cause?.name !== 'AbortError') error.value = cause?.message ?? String(cause)
  } finally { if (controller === run) { controller = null; loading.value = false } }
}
function selectRow(row) {
  selectedKey.value = row.key
  nextTick(() => {
    if (typeof document === 'undefined') return
    document.querySelector(teamComparePointSelector(row.key))?.scrollIntoView({ block: 'nearest', inline: 'center' })
  })
}
function selectPoint(point) {
  selectedKey.value = point.key
  detail.value?.focusRow?.(point.key)
}
function selectSummary(item) {
  const best = item.best?.[metric.value]
  if (best?.key) selectPoint({ key: best.key })
}
watch([fixed, chainValues], () => { if (rows.value.length || loading.value) clearResults() }, { deep: true })
watch(signature, () => { if (!opened.value) return; refreshCandidates(); clearResults() })
onBeforeUnmount(cancel)
</script>

<template>
  <div class="team-compare">
    <button ref="opener" type="button" aria-haspopup="dialog" @click="open">多轴对比</button>
    <dialog ref="dialog" class="team-compare-dialog" aria-labelledby="team-compare-title" @close="closed" @click.self="dialog.close()">
      <header class="team-compare-header"><h2 id="team-compare-title">多轴对比</h2><button type="button" autofocus @click="dialog.close()">关闭</button></header>
      <div v-if="opened" class="team-compare-body">
        <TeamComparePicker :candidates="candidates" :selected="selectedKeys" @toggle="toggleTeam" @all="selectAll" @clear="clearAll" />
        <TeamMatrixConfig :attributes="TEAM_COMPARE_ATTRIBUTES" :fixed="fixed" :chain-values="chainValues" :disabled="loading"
          @toggle-fixed="toggleFixed" @set-fixed="setFixed" @toggle-chain="toggleChain" @reset="resetConfig" />
        <div class="team-compare-controls">
          <label>图表指标<select v-model="metric"><option v-for="item in TEAM_MATRIX_METRICS" :key="item.key" :value="item.key">{{ item.label }}</option></select></label>
          <label class="team-compare-check"><input v-model="showAll" type="checkbox" /> 显示全部队伍（默认 Top {{ TEAM_COMPARE_TOP_LIMIT }}）</label>
          <button type="button" :disabled="loading || !preview.valid" @click="start">{{ loading ? '正在计算…' : '开始计算' }}</button>
          <button v-if="loading" type="button" @click="cancel">取消</button>
        </div>
        <p v-if="preview.valid" class="team-compare-status">已选 <strong>{{ preview.teams }}</strong> 支队伍 × 每队 <strong>{{ preview.perTeam }}</strong> 个变体 = <strong>{{ preview.total }}</strong> 条明细</p>
        <p v-if="preview.valid && preview.warning" class="team-compare-warning" role="status">组合数 {{ preview.total }} 条超过 {{ TEAM_COMPARE_WARN_ROWS }} 条：仍可开始计算，过程中可随时取消。</p>
        <p v-if="!preview.valid" class="team-compare-error" role="alert">{{ preview.error }}</p>
        <p v-if="loading" class="team-compare-status" role="status">正在计算 {{ progress.completed }}/{{ progress.total }} · {{ progress.currentTeam || '准备中' }}</p>
        <progress v-if="loading" :max="progress.total || 1" :value="progress.completed" aria-label="多轴对比计算进度" />
        <p v-if="error" class="team-compare-error" role="alert">{{ error }}</p>
        <ul v-if="errors.length" class="team-compare-errors"><li v-for="item in errors" :key="item.teamKey">{{ item.teamName }}：{{ item.error }}</li></ul>
        <template v-if="rows.length">
          <TeamMatrixChart :series="chartSeries" :metric="metric" :metric-label="metricInfo.label" :selected-key="selectedKey" @select="selectPoint" />
          <TeamCompareSummary :summaries="summaries" :selected-key="selectedKey" @select="selectSummary" />
          <TeamCompareDetail ref="detail" :rows="rows" :metric="metric" :selected-key="selectedKey" @select="selectRow" />
        </template>
        <p v-else-if="!loading && !error && !errors.length && preview.valid" class="team-compare-status">配置有效，点「开始计算」生成 {{ preview.total }} 条明细。</p>
      </div>
    </dialog>
  </div>
</template>