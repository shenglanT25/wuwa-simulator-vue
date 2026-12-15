<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import AnalysisOverview from './AnalysisOverview.vue'
import AxisAnalysis from './AxisAnalysis.vue'
import AnalysisEvents from './AnalysisEvents.vue'
import AnalysisDistribution from './AnalysisDistribution.vue'
import AnalysisSelection from './AnalysisSelection.vue'
import AnalysisCompare from './AnalysisCompare.vue'
import BuffWindows from './BuffWindows.vue'
import SkillCodex from './SkillCodex.vue'
import TeamMatrixView from './TeamMatrixView.vue'
import TeamCompareView from './TeamCompareView.vue'
import { currentDraftKey, useAnalysisSources } from './analysisSources.js'
import { analysisCurve, inAnalysisRange, selectAnalysisLedger } from './analysisLedger.js'
import { analysisBuffReadStepKeys, analysisEatenBuffKeys, filterAnalysisWindows, selectAnalysisBuffs } from './analysisBuffs.js'
import { selectAnalysisRange } from './analysisTimeline.js'
import { selectTimingSummary } from '../rotation/axisTiming.js'
import './axisDashboard.css'

const props = defineProps({ active: Boolean, draft: Object, draftName: String, draftVersion: Number,
  plans: Array, catalog: Object, names: Map, zoneLabels: Object,
  workspace: Object, team: Object, resourceRules: Object, selectTimingSummary: Function })
const emit = defineEmits(['edit-step'])
const { sources, sourceKey, snapshot, baseSnapshot, name, group, error, selectSource, snapshotFor, viewVariant } = useAnalysisSources(props)
const tabs = [
  { id: 'timeline', label: '时间线' }, { id: 'distribution', label: '伤害构成' },
  { id: 'hits', label: '轴步与命中' }, { id: 'buffs', label: 'Buff' },
  { id: 'effects', label: '效应' }, { id: 'codex', label: '技能文本' },
  { id: 'compare', label: '对比' }, { id: 'matrix', label: '养成对比' }, { id: 'team-compare', label: '多轴对比' },
]
const tab = ref('timeline'), visited = ref(props.active), visitedTabs = ref(new Set(['timeline']))
const selected = shallowRef(null), hover = ref(null), detail = ref(null)
const start = ref(''), end = ref(''), appliedRange = shallowRef(null), rangeError = ref('')
const actor = ref('all'), buffActor = ref('all'), buffQuery = ref(''), buffState = ref('all')
watch(() => props.active, active => { if (active) visited.value = true; else hover.value = null })
const sourceGroups = computed(() => [...new Set(sources.value.map(item => item.group))])
const ledger = computed(() => visited.value && snapshot.value ? selectAnalysisLedger(snapshot.value, props.names) : null)
const fullRange = computed(() => ledger.value?.range ?? { start: 0, end: 0 })
const range = computed(() => appliedRange.value ?? fullRange.value)
const timingSummary = computed(() => snapshot.value ? selectTimingSummary(snapshot.value.result, snapshot.value.input) : null)
const wholeRange = computed(() => range.value.start === fullRange.value.start && range.value.end === fullRange.value.end)
const matchesActor = item => actor.value === 'all' || (actor.value === 'unknown' ? !item.actor : item.actor === actor.value)
const actorLedger = computed(() => ({ steps: ledger.value.steps.filter(matchesActor), records: ledger.value.records.filter(matchesActor) }))
const curve = computed(() => analysisCurve(actorLedger.value.records, actor.value === 'all' ? snapshot.value.result.total : null))
const inRange = item => item.t === null ? wholeRange.value : inAnalysisRange(item.t, range.value)
const records = computed(() => actorLedger.value.records.filter(inRange))
const effects = computed(() => records.value.filter(item => item.kind === 'effect'))
const events = computed(() => [...actorLedger.value.steps.filter(inRange), ...records.value]
  .sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity)))
const buffs = computed(() => selectAnalysisBuffs(snapshot.value.result, ledger.value, snapshot.value.members, props.zoneLabels))
const windows = computed(() => filterAnalysisWindows(buffs.value.windows, range.value,
  { query: buffQuery.value, actor: buffActor.value, state: buffState.value }))
const eatenBuffKeys = computed(() => [...analysisEatenBuffKeys(buffs.value, ledger.value, selected.value)])
const readStepKeys = computed(() => [...analysisBuffReadStepKeys(buffs.value, ledger.value, selected.value)])
const cursor = computed(() => hover.value ?? selected.value?.t ?? null)
const editable = computed(() => sourceKey.value === currentDraftKey && group.value === '当前草稿' && snapshot.value === props.draft)
function clearSelection() { selected.value = null; hover.value = null }
function applyRange() {
  const next = selectAnalysisRange(start.value, end.value, fullRange.value)
  if (!next) { rangeError.value = '请输入整轴范围内的起止秒，起点须小于或等于终点。'; return }
  rangeError.value = ''
  if (next.start === range.value.start && next.end === range.value.end) return
  appliedRange.value = next
  clearSelection()
}
function resetRange() { start.value = ''; end.value = ''; appliedRange.value = null; rangeError.value = ''; clearSelection() }
function resetAnalysis() {
  resetRange()
  actor.value = 'all'; buffActor.value = 'all'; buffQuery.value = ''; buffState.value = 'all'
}
watch([sourceKey, group, () => editable.value ? props.draftVersion : null], resetAnalysis)
watch(snapshot, () => {
  clearSelection()
  if (appliedRange.value && !selectAnalysisRange(start.value, end.value, fullRange.value)) resetRange()
})
function selectTab(id) { tab.value = id; visitedTabs.value.add(id); hover.value = null }
function onTabKey(event) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const current = tabs.findIndex(item => item.id === tab.value)
  const next = { Home: 0, End: tabs.length - 1, ArrowLeft: (current + tabs.length - 1) % tabs.length,
    ArrowRight: (current + 1) % tabs.length }[event.key]
  selectTab(tabs[next].id)
  event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus()
}
async function selectItem(item) {
  selected.value = item
  hover.value = null
  if (!globalThis.matchMedia?.('(max-width: 960px)').matches) return
  await nextTick()
  if (selected.value !== item) return
  detail.value?.focus({ preventScroll: true })
  detail.value?.scrollIntoView({ block: 'start' })
}
function editStep(payload) { if (editable.value) emit('edit-step', { ...payload, snapshot: snapshot.value }) }
</script>

<template>
  <main v-if="visited" class="axis-dashboard" aria-labelledby="dashboard-title">
    <div class="analysis-page-heading">
      <div><h2 id="dashboard-title" data-axis-page-title="analysis" tabindex="-1">输出轴分析</h2><p>{{ name }}<template v-if="group !== '当前草稿'"> · {{ group }}</template></p></div>
      <label class="analysis-select">查看方案
        <select :value="group === '试算变体' ? 'variant:current' : sourceKey" @change="selectSource($event.target.value)">
          <option v-if="group === '试算变体'" value="variant:current">正在查看试算变体</option>
          <optgroup v-for="label in sourceGroups" :key="label" :label="label">
            <option v-for="item in sources.filter(candidate => candidate.group === label)" :key="item.key" :value="item.key">{{ item.name }}</option>
          </optgroup>
        </select>
      </label>
      <button v-if="group === '试算变体'" type="button" @click="viewVariant(null)">返回所选方案</button>
      <button type="button" class="analysis-codex-entry" @click="selectTab('codex')">角色技能文本</button>
    </div>
    <p v-if="error" class="dashboard-error" role="alert">{{ error }} <button v-if="sourceKey !== currentDraftKey" type="button" @click="selectSource(sourceKey)">重试</button></p>
    <template v-if="ledger">
      <AnalysisOverview :snapshot="snapshot" :catalog="catalog" />
      <div class="dashboard-tabs" role="tablist" aria-label="输出轴分析页签" @keydown="onTabKey">
        <button v-for="item in tabs" :id="`analysis-tab-${item.id}`" :key="item.id" type="button" role="tab"
          :aria-selected="tab === item.id" :aria-controls="`analysis-panel-${item.id}`" :tabindex="tab === item.id ? 0 : -1"
          @click="selectTab(item.id)">{{ item.label }}</button>
      </div>
      <form v-show="!['compare', 'matrix', 'team-compare', 'codex'].includes(tab)" class="analysis-toolbar analysis-scope" aria-label="分析区间" @submit.prevent="applyRange">
        <label>起始秒<input v-model="start" type="text" inputmode="decimal" :placeholder="String(fullRange.start)" @change="applyRange"></label>
        <label>结束秒<input v-model="end" type="text" inputmode="decimal" :placeholder="String(fullRange.end)" @change="applyRange"></label>
        <label v-show="tab !== 'buffs'">角色<select v-model="actor" @change="clearSelection"><option value="all">全部</option><option v-for="member in snapshot.members" :key="member.key" :value="member.key">{{ member.name }}</option><option value="unknown">归属未记录</option></select></label>
        <label v-show="tab === 'timeline' || tab === 'buffs'">Buff 触发角色<select v-model="buffActor"><option value="all">全部</option><option v-for="member in snapshot.members" :key="member.key" :value="member.key">{{ member.name }}</option><option value="unknown">未记录</option></select></label>
        <button type="submit">应用范围</button><button type="button" @click="resetRange">整轴</button>
        <p v-if="rangeError" class="dashboard-error" role="alert">{{ rangeError }}</p>
      </form>
      <div class="analysis-layout" :class="{ 'is-compare': ['compare', 'matrix', 'team-compare', 'codex'].includes(tab) }">
        <div class="analysis-main">
          <section v-for="panel in tabs" v-show="tab === panel.id" :id="`analysis-panel-${panel.id}`" :key="panel.id"
            class="analysis-panel" role="tabpanel" :aria-labelledby="`analysis-tab-${panel.id}`">
            <template v-if="visitedTabs.has(panel.id)">
              <AxisAnalysis v-if="panel.id === 'timeline'" :ledger="actorLedger" :curve="curve" :windows="windows" :range="range"
                :snapshot="snapshot" :cursor="cursor" :selected="selected?.key" :eaten-buff-keys="eatenBuffKeys"
                :read-step-keys="readStepKeys" @hover="hover = $event" @select="selectItem" />
              <AnalysisDistribution v-else-if="panel.id === 'distribution' || panel.id === 'effects'" :effects="panel.id === 'effects'"
                :records="panel.id === 'effects' ? effects : actorLedger.records" :snapshot="snapshot" :timing="timingSummary"
                :range="appliedRange" :actor="actor" @select="selectItem" />
              <AnalysisEvents v-else-if="panel.id === 'hits'" :records="events" :selected="selected?.key" ledger fixed-height label="轴步与命中" @select="selectItem" />
              <template v-else-if="panel.id === 'buffs'">
                <div class="analysis-toolbar">
                  <label>Buff 名称<input v-model="buffQuery" type="search" placeholder="按名称查找"></label>
                  <label>窗口状态<select v-model="buffState"><option value="all">全部</option><option value="open">轴末仍开</option><option value="closed">已闭合</option><option value="unknown">结束待确认</option><option value="snapshot">仅末次快照</option></select></label>
                </div>
                <BuffWindows :windows="windows" :range="range" :selected="selected?.key" :snapshot-only="buffs.snapshotOnly"
                  :members="snapshot.members" @select="selectItem" />
              </template>
              <AnalysisCompare v-else-if="panel.id === 'compare'" :sources="sources" :current="snapshot"
                :current-key="sourceKey" :draft-version="draftVersion" :active="active && tab === 'compare'"
                :snapshot-for="snapshotFor" @view-variant="viewVariant" />
              <SkillCodex v-else-if="panel.id === 'codex'" :members="snapshot.members" />
              <TeamMatrixView v-else-if="panel.id === 'matrix'" :snapshot="snapshot" embedded />
              <TeamCompareView v-else-if="panel.id === 'team-compare'" :catalog="catalog" :workspace="workspace" :team="team"
                :resource-rules="resourceRules" :select-timing-summary="selectTimingSummary" embedded />
            </template>
          </section>
        </div>
        <div v-show="!['compare', 'matrix', 'team-compare', 'codex'].includes(tab)" ref="detail" class="analysis-detail-anchor" tabindex="-1">
          <AnalysisSelection :item="selected" :ledger="ledger" :buffs="buffs" :snapshot="snapshot" :names="names"
            :zone-labels="zoneLabels" :editable="editable" @select="selectItem" @edit="editStep" />
        </div>
      </div>
    </template>
    <p v-else-if="!error" class="analysis-empty">当前没有可查看的方案。</p>
  </main>
</template>
