<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import RotationView from './rotation/RotationView.vue'
import AxisDashboard from './analysis/AxisDashboard.vue'
import { createAxisAnalysisSnapshotReader } from './analysis/axisAnalysisSnapshot.js'
import { useAxisPageNavigation } from './layout/axisPageNavigation.js'
import AxisRankingView from './ranking/AxisRankingView.vue'
import QuickAxisBar from './rotation/QuickAxisBar.vue'
import { createRotationStore } from './rotation/rotationStore.js'
import TopSummaryBar from './layout/TopSummaryBar.vue'
import MobileNavDrawer from './layout/MobileNavDrawer.vue'
import MobileTargetDrawer from './layout/MobileTargetDrawer.vue'
import AppearanceControls from './layout/AppearanceControls.vue'
import PwaControls from './pwa/PwaControls.vue'
import { registerPwa } from './pwa.js'
import TeamPanel from './team/TeamPanel.vue'
import EchoImageImport from './team/EchoImageImport.vue'
import CalculationSettings from './calculation/CalculationSettings.vue'
import { createTeamStore } from './team/teamStore.js'
import { selectPresetOptions } from './engine/selectors.js'
import { getZoneCatalog } from './engine/bridge.js'
import { createZoneLabels } from './rotation/zoneLabels.js'
import { normalizeAxisTiming, selectTimingSummary, timerDisplay, timerToActual } from './rotation/axisTiming.js'
import { useAxisHistoryShortcuts } from './rotation/useAxisHistoryShortcuts.js'
import PlanControls from './plans/PlanControls.vue'
import { createPlanStore } from './plans/planStore.js'
import { createRemoteWorkspace } from './plans/remoteWorkspace.js'
import { shouldUseRemoteWorkspace } from './plans/remoteScope.js'
import { useSkillSegmentOverrides } from './rotation/useSkillSegmentOverrides.js'
import SkillSegmentOverrideDiagnostics from './rotation/SkillSegmentOverrideDiagnostics.vue'
import './styles/layout.css'

import { readEmbeddedRules, validateResourceRules, shareResourceRules } from './rotation/resourceRules.js'
let initialRules = readEmbeddedRules(document)
const canInstallPwa = ref(false)
const pwaUpdateReady = ref(false)
const pwaError = ref('')
let pwaController = null
onMounted(async () => {
  pwaController = await registerPwa({
    onInstallPrompt: event => { canInstallPwa.value = Boolean(event) },
    onUpdateReady: registration => { pwaUpdateReady.value = Boolean(registration) },
    onError: () => { pwaError.value = 'PWA 注册失败，网页仍可正常使用；请检查 Service Worker 或网络。' },
  })
})
const storageKey = 'ww-resource-rules/1/' + JSON.stringify(initialRules)
try {
  const saved = localStorage.getItem(storageKey)
  if (saved !== null) initialRules = validateResourceRules(JSON.parse(saved))
} catch { /* embedded rules remain usable */ }
const rules = ref(initialRules)
// 技能帧表本地覆盖：先读本地（损坏时只报警不中断），再把当前这份交给 teamStore 作为初始覆盖。
const segmentOverrides = useSkillSegmentOverrides()
const segmentOverrideMap = segmentOverrides.overrides
const segmentOverrideError = segmentOverrides.error
const segmentOverrideDiagnostic = segmentOverrides.diagnostic
const team = createTeamStore(rules.value, segmentOverrides.getAll())
const { applySkillSegmentOverrides } = team
function syncSegmentOverrides() {
  return applySkillSegmentOverrides(segmentOverrides.getAll())
}
function validateSegmentOverrides(overrides) {
  return applySkillSegmentOverrides(overrides) ? '' : (team.error.value || '技能帧表覆盖无法应用')
}
function saveSegmentOverride(chr, code, segments) {
  return segmentOverrides.save(chr, code, segments, validateSegmentOverrides)
}
function resetSegmentOverride(chr, code) {
  const error = segmentOverrides.remove(chr, code)
  if (error) return error
  return syncSegmentOverrides() ? '' : (team.error.value || '恢复默认失败')
}
function exportSegmentOverrides() { return segmentOverrides.exportAll() }
function importSegmentOverrides(text) {
  return segmentOverrides.importAll(text, validateSegmentOverrides)
}
function clearSegmentOverrides() {
  return segmentOverrides.clear(validateSegmentOverrides)
}
function repairSegmentOverrides() {
  return segmentOverrides.repair(validateSegmentOverrides)
}
const timingSummary = computed(() => team.current.value?.input.axisTiming
  ? selectTimingSummary(team.current.value.result, team.current.value.input.axisTiming) : null)
function applyTiming(timing) { return team.applyAxisTiming(normalizeAxisTiming(timing)) }
// ★ resource-buff-editing（2026-12-10）：行检查器的「快捷轴级输入」写回口。
//   键是**轴级** `axisInputs`（穗穗 ssXwFfx/ssXwIv 整条轴共用），与「目标与计算口径」面板同一份输入；
//   `axisInputs` 组仍按整组替换，因此这里先合并当前 26 项；其他未提交组由 teamStore 原样保留。
function applyAxisInputs(patch) {
  const currentInputs = current.value?.result?.calculationSettings?.axisInputs ?? {}
  const ok = team.applyCalculationSettings({ axisInputs: { ...currentInputs, ...patch } })
  return ok ? '' : (team.error.value || '轴级输入写入失败')
}
// 行时间显示/回填必须吃当前轴的 timing：timerDisplay/timerToActual 原本是双参数，
// 只传时间就会退回默认 120 秒窗口（倒计时永远不出现负数）。
const axisTiming = computed(() => current.value?.input.axisTiming ?? null)
const displayTime = actualT => timerDisplay(actualT, axisTiming.value ?? undefined)
const actualTime = displayT => timerToActual(displayT, axisTiming.value ?? undefined)
function copyLoop(timing) {
  return rotation.copyLoop(timing)
}
function applyRules(next) {
  try {
    next = validateResourceRules(next)
    if (!team.applyResourceRules(next)) return team.error.value
    rules.value = next
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { return '已重算，请导出 HTML 保存规则' }
    return '已确认并保存'
  } catch (cause) { return cause.message }
}
function loadRankingAxis(candidate) {
  if (candidate.load.type === 'preset') return workspace.selectPreset(candidate.load.id)
  if (candidate.load.type === 'plan') return workspace.open(candidate.load.name)
  return true
}
function exportRules() {
  try {
    const url = URL.createObjectURL(new Blob([shareResourceRules(document, rules.value)], { type: 'text/html;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = '鸣潮伤害模拟器-含生成规则.html'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (cause) { team.error.value = cause.message }
}
const { catalog, current, schemeVersion, error, changeCharacter, changeLoadout, applyFullEchoLoadout } = team
const workspace = createPlanStore(team, undefined,
  shouldUseRemoteWorkspace() ? createRemoteWorkspace() : null)
const draftName = computed(() => workspace.active.value ? `${workspace.active.value} · 当前草稿` : '当前草稿')
const analysisReader = createAxisAnalysisSnapshotReader({
  catalog, getPlans: () => workspace.plans.value, getDraft: () => current.value,
})
async function snapshotFor(key, options = {}) {
  return analysisReader.source(key, { ...options, resourceRules: rules.value })
}
async function snapshotInput(input, name, options = {}) {
  return analysisReader.fromInput(input, name, options)
}
const rotation = createRotationStore(team)
const { rows, appendSkill } = rotation
const shell = ref(null), rotationView = ref(null)
const { page, notice: navigationNotice, go, restoreFocusAt } = useAxisPageNavigation(shell, rotationView)
const editing = computed(() => page.value === 'axis')
useAxisHistoryShortcuts(team, () => editing.value)
async function editAnalysisStep({ rowIndex, hitIndex, source, snapshot }) {
  if (snapshot !== current.value || !rows.value[rowIndex]) return
  restoreFocusAt(source)
  if (!go('axis')) return
  await nextTick()
  if (editing.value && snapshot === current.value) await rotationView.value?.inspectStep(rowIndex, hitIndex, source)
}
function returnToDashboard() { go('analysis') }
watch(schemeVersion, () => rotationView.value?.clearDashboardReturn())
const lastAdded = ref(null)
const latestRow = computed(() => rows.value.find(row => row.key === lastAdded.value))
const latest = computed(() => {
  const row = latestRow.value
  if (!row) return null
  const member = current.value?.members.find(member => member.key === row.chr || member.name === row.chr)
  const name = member?.skills.find(skill => skill.id === row.skill)?.name || row.skill
  return { label: `已追加第 ${row.rowIndex + 1} 步 · ${name} · ${row.t} 秒` }
})
function append(chr, skill) {
  if (appendSkill(chr, skill)) lastAdded.value = rows.value.at(-1).key
}
function applyEcho(key, draft) {
  return team.applyEchoLoadout(key, draft) ? '' : error.value
}
function applyImportedLoadout(key, config) {
  return applyFullEchoLoadout(key, config) ? '' : error.value
}
const options = selectPresetOptions(catalog)
const names = new Map(catalog.characters.map(({ key, name }) => [key, name]))
const zoneLabels = createZoneLabels(getZoneCatalog())
// 多怪队列联动：事件编辑器的目标候选取引擎终态队列的真实身份（名字/id）。
const targetOptions = computed(() => [...new Set((current.value?.result.monQueue?.queue ?? [])
  .map(entry => entry.name || entry.monId).filter(Boolean))])
// 「转火到此」= 在轴末追加一条 switchTarget 事件，走与手编事件相同的提交链路。
function queueSwitch(target) {
  const state = current.value
  if (!state) return
  const rows = state.input.rows
  const t = rows.length ? Number((Math.max(...rows.map(row => row.t)) + 0.5).toFixed(2)) : 0
  const chr = state.members[0]?.key ?? ''
  rotation.appendEvent({ t, chr, event: 'switchTarget', target })
}
async function focusLoadout(owner) {
  await nextTick()
  const key = String(owner ?? '')
  const card = key ? document.querySelector(`[data-member-key="${CSS.escape(key)}"]`) : null
  card?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  card?.querySelector('select')?.focus({ preventScroll: true })
}
</script>

<template>
  <div ref="shell" class="app-shell" :class="{ 'is-analysis-page': page === 'analysis' }">
    <header class="app-page-header">
      <h1 data-axis-page-title="axis" tabindex="-1">鸣潮伤害模拟器</h1>
      <nav class="app-page-nav" aria-label="主导航">
        <a href="#axis" :aria-current="editing ? 'page' : undefined" @click="go('axis', $event)">输出轴编辑</a>
        <a href="#analysis" :aria-current="page === 'analysis' ? 'page' : undefined" @click="go('analysis', $event)">输出轴分析</a>
        <a href="#echo-import" :aria-current="page === 'echo-import' ? 'page' : undefined" @click="go('echo-import', $event)">配装图片导入</a>
      </nav>
    </header>
    <p v-if="navigationNotice" class="app-error" role="status">{{ navigationNotice }}</p>
    <div v-show="page === 'analysis'">
      <AxisDashboard :active="page === 'analysis'" :draft="current" :draft-name="draftName" :draft-version="schemeVersion" :plans="workspace.plans.value"
        :catalog="catalog" :names="names" :zone-labels="zoneLabels" :snapshot-for="snapshotFor"
        :snapshot-input="snapshotInput" :workspace="workspace" :team="team" :resource-rules="rules"
        :select-timing-summary="selectTimingSummary" @edit-step="editAnalysisStep" />
    </div>
    <div v-show="page === 'echo-import'" class="echo-import-page">
      <EchoImageImport :members="current.members" :catalog="catalog" :apply-loadout="applyImportedLoadout" />
    </div>
    <div v-show="editing" class="axis-editor-page">
    <div class="app-heading">
      <PlanControls :workspace="workspace" :options="options" @error="error = $event" />
      <AxisRankingView :catalog="catalog" :workspace="workspace" :team="team" :resource-rules="rules" :select-timing-summary="selectTimingSummary" @load="loadRankingAxis" />
      <AppearanceControls />
      <PwaControls :can-install="canInstallPwa" :update-ready="pwaUpdateReady"
        :install="() => pwaController?.install()" :update="() => pwaController?.update()" />
      <button type="button" @click="exportRules">导出含生成规则的 HTML</button>
    </div>
    <p v-if="pwaError" role="alert" class="app-error">{{ pwaError }}</p>
    <p v-if="error" role="alert" class="app-error">{{ error }}</p>
    <SkillSegmentOverrideDiagnostics :message="segmentOverrideError" :diagnostic="segmentOverrideDiagnostic"
      :repair="repairSegmentOverrides" :clear="clearSegmentOverrides" />
    <div v-if="current" class="app-grid">
      <TeamPanel :members="current.members" :catalog="catalog" :apply-echo="applyEcho" @character="changeCharacter" @loadout="changeLoadout">
        <CalculationSettings :snapshot="current" :catalog="catalog" @apply="team.applyCalculationSettings" @switch="queueSwitch" />
      </TeamPanel>
      <main>
        <TopSummaryBar :result="current.result" :members="current.members" :timing-summary="timingSummary" />
        <MobileTargetDrawer :snapshot="current" :catalog="catalog" :apply-settings="team.applyCalculationSettings" :error="error" @switch="queueSwitch" />
        <MobileNavDrawer :members="current.members" :catalog="catalog" :apply-echo="applyEcho" @character="changeCharacter" @loadout="changeLoadout" />
        <RotationView ref="rotationView" :rows="rows" :names="names" :result="current.result" :members="current.members" :rotation="rotation" :history="team" :copy-loop="copyLoop" :resource-rules="rules" :apply-resource-rules="applyRules" :zone-labels="zoneLabels" :target-options="targetOptions"
          :segment-overrides="segmentOverrideMap" :save-segment-override="saveSegmentOverride" :reset-segment-override="resetSegmentOverride"
          :clear-segment-overrides="clearSegmentOverrides" :export-segment-overrides="exportSegmentOverrides" :import-segment-overrides="importSegmentOverrides"
          :timing="current.input.axisTiming" :timer-display="displayTime" :timer-to-actual="actualTime" @apply-timing="applyTiming" @return-to-dashboard="returnToDashboard"
          :apply-axis-inputs="applyAxisInputs" @edit-loadout="focusLoadout" />
      </main>
    </div>
    <QuickAxisBar v-if="current" :members="current.members" :rows="rows" :latest="latest" :has-rows="rows.length > 0" @append="append"
      @locate="rotationView?.focusRow(latestRow?.key ?? rows.at(-1)?.key)" />
    </div>
  </div>
</template>
