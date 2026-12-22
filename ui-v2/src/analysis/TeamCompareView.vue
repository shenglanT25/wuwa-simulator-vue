<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import TeamMatrixChart from './TeamMatrixChart.vue'
import TeamMatrixConfig from './TeamMatrixConfig.vue'
import TeamComparePicker from './TeamComparePicker.vue'
import TeamCompareSummary from './TeamCompareSummary.vue'
import TeamCompareDetail from './TeamCompareDetail.vue'
import { TEAM_MATRIX_METRICS } from './teamMatrix.js'
import { TEAM_COMPARE_ATTRIBUTES, TEAM_COMPARE_TOP_LIMIT, TEAM_COMPARE_WARN_ROWS, buildTeamCompareAsync, buildTeamComparePreview } from './teamCompare.js'
import { useTeamCompareConfigs } from './useTeamCompareConfigs.js'
import { teamCompareChartSeries, teamComparePointSelector } from './teamCompareView.js'
import { collectRankingCandidates, stableRankingString } from '../ranking/axisRanking.js'
import './teamMatrix.css'
import './teamCompare.css'

const props = defineProps({ catalog: Object, workspace: Object, team: Object, resourceRules: Object, selectTimingSummary: Function, runtime: Object, autoOpen: Boolean, embedded: Boolean })
const dialog = ref(null)
const opener = ref(null)
const detail = ref(null)
const opened = ref(false)
const candidates = ref([])
const selectedKeys = ref([])
const { configsByTeam, configTeamKey, currentConfig, ensureTeamConfig, syncConfigTeam,
  resetConfig, resetAllConfigs, copyCurrentConfig, toggleFixed, setFixed, toggleChain } = useTeamCompareConfigs()
const hiddenSeriesKeys = ref([])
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
  { configsByTeam: configsByTeam.value }, props.runtime ?? {}))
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
  selectedKeys.value.forEach(ensureTeamConfig)
  syncConfigTeam(selectedKeys.value)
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
function open() {
  if (props.embedded) {
    if (!opened.value) { refreshCandidates(); opened.value = true }
    return
  }
  refreshCandidates()
  dialog.value?.showModal()
  opened.value = true
  if (dialog.value) dialog.value.scrollTop = 0
}
function closed() { opened.value = false; cancel(); opener.value?.focus() }
function cancel() { controller?.abort(); controller = null; loading.value = false }
function toggleTeam(key) {
  if (selectedKeys.value.includes(key)) {
    selectedKeys.value = selectedKeys.value.filter(item => item !== key)
    hiddenSeriesKeys.value = hiddenSeriesKeys.value.filter(item => item !== key)
  } else {
    ensureTeamConfig(key)
    selectedKeys.value = [...selectedKeys.value, key]
  }
  syncConfigTeam(selectedKeys.value)
  clearResults()
}
function selectAll(keys) {
  const merged = new Set([...selectedKeys.value, ...keys])
  selectedKeys.value = candidates.value.map(candidate => candidate.key).filter(key => merged.has(key))
  selectedKeys.value.forEach(ensureTeamConfig)
  syncConfigTeam(selectedKeys.value)
  clearResults()
}
function clearAll() { selectedKeys.value = []; configTeamKey.value = ''; hiddenSeriesKeys.value = []; clearResults() }
function toggleSeries(key) {
  hiddenSeriesKeys.value = hiddenSeriesKeys.value.includes(key) ? hiddenSeriesKeys.value.filter(item => item !== key) : [...hiddenSeriesKeys.value, key]
}
function showAllSeries() { hiddenSeriesKeys.value = [] }
function hideAllSeries() { hiddenSeriesKeys.value = chartSeries.value.map(series => series.key) }
async function start() {
  if (!preview.value.valid) return
  clearResults()
  const run = new AbortController()
  controller = run
  loading.value = true
  progress.value = { completed: 0, total: preview.value.total, currentTeam: '' }
  try {
    const result = await buildTeamCompareAsync(selectedCandidates.value, { configsByTeam: configsByTeam.value }, {
      ...(props.runtime ?? {}), cache, signal: run.signal, onProgress: value => { progress.value = value },
    })
    if (run.signal.aborted || controller !== run) return
    rows.value = result.rows
    summaries.value = result.summaries
    errors.value = result.errors
    hiddenSeriesKeys.value = []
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
watch(configsByTeam, () => { if (rows.value.length || loading.value) clearResults() }, { deep: true })
watch(signature, () => { if (!opened.value) return; refreshCandidates(); clearResults() })
onMounted(() => {
  if (props.embedded) { opened.value = true; refreshCandidates(); return }
  if (props.autoOpen && !opened.value) open()
})
onBeforeUnmount(cancel)
</script>

<template>
  <div class="team-compare" :class="{ 'is-embedded': embedded }">
    <button v-if="!embedded" ref="opener" type="button" aria-haspopup="dialog" @click="open">多轴对比</button>
    <dialog ref="dialog" class="team-compare-dialog" :class="{ 'is-embedded': embedded }" :open="embedded || undefined"
      aria-labelledby="team-compare-title" @close="closed" @click.self="embedded ? null : dialog.close()">
      <header class="team-compare-header"><h2 id="team-compare-title">多轴对比</h2><button v-if="!embedded" type="button" autofocus @click="dialog.close()">关闭</button></header>
      <div v-if="opened || embedded" class="team-compare-body">
        <TeamComparePicker :candidates="candidates" :selected="selectedKeys" :descriptions="preview.teamCounts" @toggle="toggleTeam" @all="selectAll" @clear="clearAll" />
        <section class="team-compare-config-panel" aria-label="逐队配置">
          <div class="team-compare-actions">
            <label>当前配置队伍
              <select v-model="configTeamKey" :disabled="loading || !selectedCandidates.length">
                <option v-for="candidate in selectedCandidates" :key="candidate.key" :value="candidate.key">{{ candidate.name }}</option>
              </select>
            </label>
            <button type="button" :disabled="loading || !configTeamKey" @click="copyCurrentConfig(selectedKeys)">复制当前配置到所有选中队伍</button>
            <button type="button" :disabled="loading || !selectedKeys.length" @click="resetAllConfigs(selectedKeys)">恢复所有默认配置</button>
          </div>
          <TeamMatrixConfig :attributes="TEAM_COMPARE_ATTRIBUTES" :fixed="currentConfig.fixed" :chain-values="currentConfig.chainValues" :disabled="loading || !configTeamKey"
            @toggle-fixed="toggleFixed" @set-fixed="setFixed" @toggle-chain="toggleChain" @reset="resetConfig" />
        </section>
        <div class="team-compare-controls">
          <label>图表指标<select v-model="metric"><option v-for="item in TEAM_MATRIX_METRICS" :key="item.key" :value="item.key">{{ item.label }}</option></select></label>
          <label class="team-compare-check"><input v-model="showAll" type="checkbox" /> 显示全部队伍（默认 Top {{ TEAM_COMPARE_TOP_LIMIT }}）</label>
          <button type="button" :disabled="loading || !preview.valid" @click="start">{{ loading ? '正在计算…' : '开始计算' }}</button>
          <button v-if="loading" type="button" @click="cancel">取消</button>
        </div>
        <div v-if="preview.valid" class="team-compare-preview">
          <p class="team-compare-status">已选 <strong>{{ preview.teams }}</strong> 队；合计 <strong>{{ preview.total }}</strong> 个变体。</p>
          <details class="team-compare-preview-detail"><summary>查看每队变体数</summary><ul><li v-for="item in preview.teamCounts" :key="item.teamKey">{{ item.teamName }}：{{ item.variantCount }} 个变体</li></ul></details>
        </div>
        <p v-if="preview.valid && preview.warning" class="team-compare-warning" role="status">组合数 {{ preview.total }} 条超过 {{ TEAM_COMPARE_WARN_ROWS }} 条：仍可开始计算，过程中可随时取消。</p>
        <p v-if="!preview.valid" class="team-compare-error" role="alert">{{ preview.error }}</p>
        <p v-if="loading" class="team-compare-status" role="status">正在计算 {{ progress.completed }}/{{ progress.total }} · {{ progress.currentTeam || '准备中' }}</p>
        <progress v-if="loading" :max="progress.total || 1" :value="progress.completed" aria-label="多轴对比计算进度" />
        <p v-if="error" class="team-compare-error" role="alert">{{ error }}</p>
        <ul v-if="errors.length" class="team-compare-errors"><li v-for="item in errors" :key="item.teamKey">{{ item.teamName }}：{{ item.error }}</li></ul>
        <template v-if="rows.length">
          <TeamMatrixChart :series="chartSeries" :metric="metric" :metric-label="metricInfo.label" :selected-key="selectedKey" :hidden-series-keys="hiddenSeriesKeys"
            @select="selectPoint" @toggle-series="toggleSeries" @show-all-series="showAllSeries" @hide-all-series="hideAllSeries" />
          <TeamCompareSummary :summaries="summaries" :selected-key="selectedKey" @select="selectSummary" />
          <TeamCompareDetail ref="detail" :rows="rows" :metric="metric" :selected-key="selectedKey" @select="selectRow" />
        </template>
        <p v-else-if="!loading && !error && !errors.length && preview.valid" class="team-compare-status">配置有效，点「开始计算」生成 {{ preview.total }} 条明细。</p>
      </div>
    </dialog>
  </div>
</template>