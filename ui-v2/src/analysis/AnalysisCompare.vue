<script setup>
import { computed, ref } from 'vue'
import { ANALYSIS_CHAINS, ANALYSIS_OVERLAY_LIMIT, ANALYSIS_WEAPONS } from './analysisComparison.js'
import { useAnalysisCompare } from './useAnalysisCompare.js'
import { formatDamage } from './axisAnalysis.js'
import CumulativeChart from './CumulativeChart.vue'

const props = defineProps({ sources: Array, current: Object, currentKey: String, draftVersion: Number, active: Boolean, snapshotFor: Function })
const emit = defineEmits(['view-variant'])
const compare = useAnalysisCompare(props)
const {
  sources, overlays, overlayRows, overlayFresh, baselineKey, current,
  addSource, removeOverlay, setProfile, runOverlay,
  scanSourceKey, scanRole, scan, scanDetail, scanMembers, scanRoleName, scanMatrix, selectedScan,
  metric, loading, progress, error, overlayRange, comparisonSeries,
  runScan, selectScanCell, cellDelta, addScanToOverlay,
} = compare
const mode = ref('overlay')
const metricOptions = [
  { key: 'practicalDamage', label: '实战伤害' }, { key: 'practicalDps', label: '实战 DPS' },
  { key: 'loopDamage', label: '循环伤害' }, { key: 'loopDps', label: '循环 DPS' },
  { key: 'idealDamage', label: '理想伤害' }, { key: 'idealDps', label: '理想 DPS' },
]
const value = number => Number.isFinite(number) ? formatDamage(number) : '未配置'
const delta = number => number === null || number === undefined ? '—' : `${number > 0 ? '+' : ''}${(number * 100).toFixed(1)}%`
const scanValues = computed(() => (scan.value?.rows ?? []).map(row => row.metrics?.[metric.value]).filter(Number.isFinite))
const scanMin = computed(() => Math.min(...scanValues.value))
const scanMax = computed(() => Math.max(...scanValues.value))
function heat(row) {
  const value = row?.metrics?.[metric.value]
  if (!Number.isFinite(value) || scanMax.value === scanMin.value) return 0
  return (value - scanMin.value) / (scanMax.value - scanMin.value)
}
function heatStyle(row) {
  return { background: `color-mix(in srgb, var(--accent) ${Math.round(5 + heat(row) * 38)}%, var(--background))` }
}
function scenarioSnapshot(item) {
  return item.snapshot?.result ? { ...item.snapshot, timingSummary: undefined } : null
}
</script>

<template>
  <section class="analysis-compare" aria-label="方案叠图和链阶扫描">
    <div class="analysis-compare-tabs" role="tablist" aria-label="对比方式">
      <button type="button" role="tab" :aria-selected="mode === 'overlay'" @click="mode = 'overlay'">方案叠图</button>
      <button type="button" role="tab" :aria-selected="mode === 'scan'" @click="mode = 'scan'">链阶扫描</button>
    </div>
    <p v-if="error" role="alert" class="dashboard-error">{{ error }}</p>
    <template v-if="mode === 'overlay'">
      <header class="analysis-compare-head"><div><h3>方案叠图</h3><p>同一实际秒数刻度 · 多方案独立曲线</p></div>
        <button type="button" :disabled="loading || !overlays.length" @click="runOverlay">{{ loading ? '正在比较…' : '开始比较' }}</button></header>
      <div class="analysis-overlay-list">
        <article v-for="item in overlays" :key="item.key" class="analysis-overlay-source">
          <label class="analysis-check"><input type="radio" name="analysis-baseline" :value="item.key" v-model="baselineKey" /> 比较基准</label>
          <strong>{{ item.source.name }}</strong><button type="button" :disabled="loading" @click="removeOverlay(item.key)">移除</button>
          <p>{{ item.source.source === 'variant' ? item.source.name : '' }}</p>
          <div class="analysis-profile-grid">
            <label v-for="member in (item.source?.snapshot?.members ?? item.snapshot?.members ?? [])" :key="`${item.key}:${member.key}:chain`">{{ member.name }}链
              <select :value="item.profile[member.key]?.chain ?? member.chain" :disabled="loading" @change="setProfile(item.key, member.key, 'chain', Number($event.target.value))"><option v-for="option in ANALYSIS_CHAINS" :key="option" :value="option">{{ option }} 链</option></select>
            </label>
            <label v-for="member in (item.source?.snapshot?.members ?? item.snapshot?.members ?? [])" :key="`${item.key}:${member.key}:weapon`">{{ member.name }}阶
              <select :value="item.profile[member.key]?.weapon ?? member.weapon" :disabled="loading" @change="setProfile(item.key, member.key, 'weapon', Number($event.target.value))"><option v-for="option in ANALYSIS_WEAPONS" :key="option" :value="option">{{ option }} 阶</option></select>
            </label>
          </div>
        </article>
      </div>
      <label class="analysis-select">添加方案
        <select :value="''" :disabled="loading || overlays.length >= ANALYSIS_OVERLAY_LIMIT" @change="addSource($event.target.value)">
          <option value="">选择当前草稿、自建轴或已核验／待核验轴</option>
          <option v-for="source in sources.filter(item => !overlays.some(entry => entry.source.key === item.key))" :key="source.key" :value="source.key">{{ source.group }} · {{ source.name }}</option>
        </select>
      </label>
      <p class="analysis-track-key">{{ overlays.length }} / {{ ANALYSIS_OVERLAY_LIMIT }} 条曲线；方案设置不会写回轴。</p>
      <p v-if="loading" role="status">试算 {{ progress.completed }} / {{ progress.total }} · {{ progress.label }}</p>
      <template v-if="overlayRows.length">
        <div class="analysis-toolbar"><label>伤害口径
          <select v-model="metric"><option v-for="item in metricOptions" :key="item.key" :value="item.key">{{ item.label }}</option></select>
        </label><span v-if="!overlayFresh" class="analysis-stale">方案或配置已变化，请重新比较。</span></div>
        <ul class="analysis-series-legend"><li v-for="(item, index) in overlayRows" :key="item.key" :data-tone="index"><i aria-hidden="true"></i>{{ item.name }}<span v-if="item.mismatch"> · 非同口径</span></li></ul>
        <CumulativeChart :points="[]" :series="comparisonSeries" :range="overlayRange" :stack-line="false" heading="累计伤害对比" />
        <div class="analysis-table-scroll"><table class="analysis-compare-table"><thead><tr><th scope="col">方案</th><th scope="col">总伤</th><th scope="col">{{ metricOptions.find(item => item.key === metric)?.label }}</th><th scope="col">相对基准</th><th scope="col">操作</th></tr></thead><tbody>
          <tr v-for="item in overlayRows" :key="item.key"><th scope="row">{{ item.name }}<small>{{ item.snapshot.members.map(member => `${member.name} ${item.snapshot.input.loadout?.[member.key]?.chain ?? member.chain}链/${item.snapshot.input.loadout?.[member.key]?.weapon ?? member.weapon}阶`).join(' · ') }}</small></th>
            <td>{{ value(item.metrics.total) }}</td><td>{{ value(item.metrics[metric]) }}</td><td>{{ delta(item.delta) }}</td>
            <td><button type="button" @click="emit('view-variant', scenarioSnapshot(item))">只读查看</button></td></tr>
        </tbody></table></div>
      </template>
    </template>
    <template v-else>
      <header class="analysis-compare-head"><div><h3>链阶扫描</h3><p>单次只变一个队伍角色的链数与武器阶 · 颜色越亮收益越高</p></div></header>
      <div class="analysis-scan-controls">
        <label>方案<select v-model="scanSourceKey" :disabled="loading"><option v-for="item in sources" :key="item.key" :value="item.key">{{ item.group }} · {{ item.name }}</option></select></label>
        <label>角色<select v-model="scanRole" :disabled="loading || !scanMembers.length"><option v-for="member in scanMembers" :key="member.key" :value="member.key">{{ member.name }}</option></select></label>
        <label>指标<select v-model="metric"><option v-for="item in metricOptions" :key="item.key" :value="item.key">{{ item.label }}</option></select></label>
        <button type="button" :disabled="loading || !scanRole" @click="runScan">{{ loading ? '正在扫描…' : '开始扫描 35 种组合' }}</button>
      </div>
      <p v-if="loading" role="status">{{ progress.completed }} / {{ progress.total }} · {{ progress.label }}</p>
      <template v-if="scan">
        <p class="analysis-track-key">相对原配置：{{ value(scan.baseMetrics[metric]) }} · {{ metricOptions.find(item => item.key === metric)?.label }}</p>
        <div class="analysis-table-scroll"><table class="analysis-scan-table"><thead><tr><th scope="col">链＼阶</th><th v-for="weapon in ANALYSIS_WEAPONS" :key="weapon" scope="col">{{ weapon }} 阶</th></tr></thead>
          <tbody><tr v-for="chain in ANALYSIS_CHAINS" :key="chain"><th scope="row">{{ chain }} 链</th><td v-for="weapon in ANALYSIS_WEAPONS" :key="weapon">
            <button type="button" :style="heatStyle(scanMatrix.get(`${chain}:${weapon}`))"
              :class="{ selected: selectedScan?.member.chain === chain && selectedScan?.member.weapon === weapon,
                baseline: scanMatrix.get(`${chain}:${weapon}`)?.key === scan.baseKey }"
              :aria-pressed="selectedScan?.member.chain === chain && selectedScan?.member.weapon === weapon"
              @click="selectScanCell(chain, weapon)">
              <b>{{ value(scanMatrix.get(`${chain}:${weapon}`)?.metrics?.[metric]) }}</b>
              <small>{{ delta(cellDelta(chain, weapon, metric)) }}</small>
              <span v-if="scanMatrix.get(`${chain}:${weapon}`)?.error">失败</span><span v-else-if="scanMatrix.get(`${chain}:${weapon}`)?.key === scan.baseKey">原配置</span>
            </button>
          </td></tr></tbody></table></div>
        <div v-if="selectedScan" class="analysis-compare-detail">
          <h4>{{ scanRoleName }} · {{ selectedScan.member.chain }} 链 / {{ selectedScan.member.weapon }} 阶</h4>
          <p>{{ metricOptions.find(item => item.key === metric)?.label }} {{ value(selectedScan.metrics?.[metric]) }} · 相对原配置 {{ delta(cellDelta(selectedScan.member.chain, selectedScan.member.weapon, metric)) }}</p>
          <button type="button" :disabled="!scanDetail" @click="emit('view-variant', scanDetail)">只读查看变体</button>
          <button type="button" :disabled="!scanDetail || overlays.length >= ANALYSIS_OVERLAY_LIMIT" @click="addScanToOverlay(selectedScan)">加入方案叠图</button>
        </div>
      </template>
    </template>
  </section>
</template>
