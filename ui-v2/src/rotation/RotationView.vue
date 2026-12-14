<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import AxisRotationTable from './AxisRotationTable.vue'
import AxisRowCard from './AxisRowCard.vue'
import AxisPanelHeading from './AxisPanelHeading.vue'
import AxisHealthPanel from './AxisHealthPanel.vue'
import { useAxisHealth } from './useAxisHealth.js'
import ResourceAnomalyBar from './ResourceAnomalyBar.vue'
import AxisFollowUpCard from './AxisFollowUpCard.vue'
import AxisToolbar from './AxisToolbar.vue'
import AxisCopyNotice from './AxisCopyNotice.vue'
import { useAxisBatchSelection } from './useAxisBatchSelection.js'
import { useAxisCopyFeedback } from './useAxisCopyFeedback.js'
import { useAxisEditActions } from './useAxisEditActions.js'
import AxisEventDialog from './AxisEventDialog.vue'
import RowBreakdownDrawer from './RowBreakdownDrawer.vue'
import RowOverrideForm from './RowOverrideForm.vue'
import ShaoguangLedger from './ShaoguangLedger.vue'
import BlazeLedger from './BlazeLedger.vue'
import { selectRowBreakdown } from './rowBreakdown.js'
import { skillDescription } from './skillOptions.js'
import { useRotationWindow } from './useRotationWindow.js'
import { useMobileTimeFocus } from './useMobileTimeFocus.js'
import { useAxisRowDisplay } from './useAxisRowDisplay.js'
import { useAxisInsertion } from './useAxisInsertion.js'
import { useRowFocus } from './useRowFocus.js'
import { annotateAxisOrder } from './axisOrder.js'
import { normalizeAxisTiming } from './axisTiming.js'
import './rotation.css'
import './axisRowClarity.css'
const props = defineProps({ rows: Array, names: Map, result: Object, members: Array, rotation: Object, resourceRules: Object, applyResourceRules: Function, zoneLabels: Object, targetOptions: { type: Array, default: () => [] }, timing: Object, timerDisplay: Function, timerToActual: Function, history: Object, copyLoop: Function,
  // 技能帧表本地覆盖（parallel/skill-segments-frame-editor）：由 App 的 useSkillSegmentOverrides 注入。
  segmentOverrides: Object, saveSegmentOverride: Function, resetSegmentOverride: Function, clearSegmentOverrides: Function, exportSegmentOverrides: Function, importSegmentOverrides: Function,
  // ★ resource-buff-editing：行检查器的「快捷轴级输入」写回口（App → teamStore.applyCalculationSettings）。
  applyAxisInputs: Function })
const emit = defineEmits(['applyTiming', 'returnToDashboard', 'editLoadout'])
const dashboardReturnVisible = ref(false)
const countdown = computed(() => normalizeAxisTiming(props.timing).mode === 'countdown')
const idealEnd = computed(() => Math.max(0, ...props.rows.map(row => Number(row.t) || 0)))
// 展示列表混排手动轴行与只读的派生小行；派生行不进入可编辑输入。
const showFollowUps = ref(true)
const { memberByActor, rowMode, rowSkills, rowSkill, rowCardDescription, followUps, followUpSummary, followUpTitle } = useAxisRowDisplay(props)
const displayItems = computed(() => {
  const list = props.rows.map(row => ({ kind: 'row', key: row.key, row, t: row.t, order: row.rowIndex }))
  if (showFollowUps.value) {
    for (const item of followUps.value.items) list.push({ ...item, key: `fu-${item.hit.idx}`, t: item.hit.t, order: item.hit.idx ?? 0 })
    for (const group of followUps.value.unknownSeconds) list.push({ kind: 'unknown', key: `unk-${group.second}`, group, t: group.second, order: 0 })
  }
  const rank = { row: 0, auto: 1, attach: 1, unknown: 2 }
  return annotateAxisOrder(list.sort((a, b) => a.t - b.t || rank[a.kind] - rank[b.kind] || a.order - b.order))
})
const orderGroupCount = computed(() => new Set(displayItems.value
  .filter(item => item.orderCount > 1).map(item => item.orderGroup)).size)
const { desktop, viewport, rowHeight, followHeight, virtual, visible, before, after, measure, queueMeasure, offsetOf } = useRotationWindow(displayItems)
const { keyboardSpace, focus: focusTime, blur: blurTime } = useMobileTimeFocus()
const drawer = ref(null)
const rowForm = ref(null)
const buffStates = ref(null)
const rowFormDirty = ref(false)
const eventDialog = ref(null)
const pendingInsertBeforeKey = ref(null)
const inspectedKey = ref(null)
const { lastEditedKey, markEdited, updateRow, applyOverrides, saveResources } = useRowFocus(props, inspectedKey)
const focusedKey = ref(null)
const sortNotice = ref('')
const batch = useAxisBatchSelection(computed(() => props.rows ?? []))
const selectedHit = ref(null), selectedFollowUp = ref(null), selectedFollowUpKind = ref(null), selectedUnknown = ref(null)
watch(() => props.result, () => { selectedHit.value = null })
defineExpose({ focusRow, inspectHit, inspectStep,
  closeInspector: () => drawer.value?.isOpen() ? drawer.value.close(() => {}) : true,
  clearDashboardReturn: () => { dashboardReturnVisible.value = false } })
const inspected = computed(() => selectRowBreakdown(props.result,
  props.rows.find(row => row.key === inspectedKey.value)?.rowIndex))
const inspectedSkill = computed(() => rowSkill(inspected.value))
const editContext = computed(() => inspected.value && props.rotation.inspectSettings(inspected.value.rowIndex))
const inspectedResourceDeltas = computed(() => props.rows.find(row => row.key === inspectedKey.value)?.resourceDeltas ?? [])
const sameSkillSteps = computed(() => {
  const current = props.rows.find(row => row.key === inspectedKey.value)
  if (!current) return []
  const member = props.members.find(item => [item.key, item.name].includes(current.chr))
  const actors = new Set([current.chr, member?.key, member?.name].filter(Boolean))
  return props.rows.filter(row => row.skill === current.skill && actors.has(row.chr)).map(row => row.rowIndex + 1)
})
const { panel, openHealth, locateIssue } = useAxisHealth(props, { viewport, drawer, inspected, rowSkill, focusRow, openRow, openEvent })
function inspect(row) {
  if (row.event) openEvent(row)
  else openRow(row)
}
function openEvent(row = null, fromDashboard = false) {
  dashboardReturnVisible.value = fromDashboard === true
  if (row) {
    markEdited(row.key); eventDialog.value.open(row)
    return
  }
  const last = props.rows.at(-1)
  const chr = memberByActor.value.get(last?.chr)?.key ?? props.members[0]?.key ?? ''
  eventDialog.value.open({ t: last ? Number((last.t + 0.5).toFixed(2)) : 0, chr, event: 'fieldEnter' })
}
function saveEvent(draft, key) {
  if (key == null) {
    const beforeKey = pendingInsertBeforeKey.value
    const added = beforeKey ? props.rotation.insertEventBefore(beforeKey, draft) : props.rotation.appendEvent(draft)
    pendingInsertBeforeKey.value = null
    if (added == null) return props.rotation.error.value
    eventDialog.value.close()
    focusRow(markEdited(added))
    return ''
  }
  if (!props.rotation.updateEvent(key, draft)) return props.rotation.error.value
  eventDialog.value.close()
  focusRow(markEdited(key))
  return ''
}
function openEventBefore(type) {
  const key = inspectedKey.value
  const row = props.rows.find(item => item.key === key)
  if (!row) return
  if (drawer.value?.isOpen() && drawer.value.close() === false) return
  pendingInsertBeforeKey.value = key
  eventDialog.value.openBefore(row, type)
}
function changeBuffStates(states) { buffStates.value = states }
function applyHitBuffStates(states) {
  rowForm.value?.setBuffStates(states)
  buffStates.value = states
}
function openRow(row, hitIndex = null, fromDashboard = false) {
  if (inspectedKey.value !== row.key && !drawer.value.confirmLeave()) return false
  dashboardReturnVisible.value = fromDashboard
  inspectedKey.value = markEdited(row.key)
  buffStates.value = null
  selectedHit.value = hitIndex
  selectedFollowUp.value = null
  selectedFollowUpKind.value = null
  selectedUnknown.value = null
  drawer.value.open(() => focusRow(row.key))
  return true
}
// ★ resource-anomaly-consumption（2026-12-11）：资源异常事件条与行检查器的「定位来源行」共用同一入口 ——
//   按**行号**找到那一行并打开它的检查器（跨角色生成也落在真实那一行上）。
function locateRow(rowIndex) {
  const row = (props.rows ?? []).find(item => item.rowIndex === rowIndex)
  if (row) openRow(row)
}
function editLoadout(owner) {
  if (drawer.value?.close()) emit('editLoadout', owner)
}
function openFollowUp(item) {
  if (item.kind === 'unknown') {
    if (!drawer.value.confirmLeave()) return
    inspectedKey.value = null
    selectedHit.value = null
    selectedFollowUp.value = null
    selectedFollowUpKind.value = null
    selectedUnknown.value = item.group
    drawer.value.open(null)
    return
  }
  const owner = props.rows.find(row => row.rowIndex === item.ownerRowIndex)
  if (!owner) return
  if (owner.key === inspectedKey.value && !drawer.value.confirmLeave()) return
  if (!openRow(owner)) return
  selectedFollowUp.value = item.hit
  selectedFollowUpKind.value = item.kind
}
async function inspectHit(rowIndex, hitIndex, fromDashboard = false) {
  const row = props.rows[rowIndex]
  if (!row || !props.result.rows[rowIndex]?.hitIndexes.includes(hitIndex)) return
  if (!drawer.value.isOpen()) await focusRow(row.key)
  openRow(row, props.result.rows[rowIndex].hitIndexes.indexOf(hitIndex), fromDashboard)
}
async function inspectStep(rowIndex, hitIndex) {
  const row = props.rows[rowIndex]
  if (!row) return
  if (props.result.rows[rowIndex]?.hitIndexes.includes(hitIndex)) return inspectHit(rowIndex, hitIndex, true)
  await focusRow(row.key)
  if (row.event) openEvent(row, true)
  else openRow(row, null, true)
}
async function focusRow(key) {
  await nextTick()
  const row = props.rows.find(row => row.key === key)
  if (!row) return
  const selector = `[data-row-key="${key}"] .inspect-row`
  const index = displayItems.value.findIndex(item => item.kind === 'row' && item.row.key === key)
  if (virtual.value && !viewport.value.querySelector(selector)) {
    // 按展示列表的累计高度定位，派生小行也算在内。
    if (index >= 0) viewport.value.scrollTop = offsetOf(index)
    measure()
    await nextTick()
  }
  const button = viewport.value.querySelector?.(selector)
  button?.focus({ preventScroll: true })
  if (desktop.value) button?.scrollIntoView?.({ block: 'nearest' })
  else button?.closest('li')?.scrollIntoView({ block: 'center', inline: 'nearest' })
}
const copyFeedback = useAxisCopyFeedback(focusRow)
const { undo, redo, undoCopy, copyLoop, deleteSegment, removeStepRange, toggleAll, removeSelected, onEdit, sort } = useAxisEditActions({
  props, batch, copyFeedback, focusRow, sortNotice, focusedKey, markEdited,
})
const { notice: insertionNotice, highlightedKey, insert } = useAxisInsertion(props, drawer, focusRow, () => inspectedKey.value)
const activeHighlightedKey = computed(() => highlightedKey.value ?? copyFeedback.highlightedKey.value)

</script>
<template>
  <section class="axis-panel" aria-labelledby="rotation-title" :class="{ 'is-time-keyboard-open': keyboardSpace > 0 }"
    :style="keyboardSpace ? { paddingBottom: `${keyboardSpace}px` } : undefined">
    <button v-if="dashboardReturnVisible" type="button" class="dashboard-return" @click="emit('returnToDashboard')">返回输出轴分析</button>
    <AxisPanelHeading @health="openHealth" :count="rows.length" :direct="result.direct" :effect="result.effect" :rows="rows" :members="members"
      :append-skill="rotation?.appendSkill" :follow-up-count="followUps.items.length" :order-group-count="orderGroupCount"
      :unknown-count="followUps.unknownSeconds.reduce((total, group) => total + group.hits.length, 0)"
      :show-follow-ups="showFollowUps" @add-event="openEvent(null)" @toggle-follow-ups="showFollowUps = !showFollowUps" />
    <p v-if="insertionNotice" class="insertion-notice" role="status" aria-live="polite">{{ insertionNotice }}</p>
    <p v-if="sortNotice" class="sort-notice" role="status" aria-live="polite">{{ sortNotice }}</p>
    <AxisCopyNotice :notice="copyFeedback.notice.value" @undo="undoCopy" />
    <AxisToolbar :count="rows.length" :timing="timing" :ideal-end="idealEnd" :current-rows="rows"
      :can-undo="history?.canUndo?.value ?? false" :can-redo="history?.canRedo?.value ?? false"
      :undo-label="history?.undoLabel?.value ?? ''" :redo-label="history?.redoLabel?.value ?? ''"
      :batch-mode="batch.batchMode.value" :selected-count="batch.selectedCount.value" :all-selected="batch.allSelected.value"
      :has-selection="batch.hasSelection.value" :copying="copyFeedback.copying.value"
      @sort="sort" @undo="undo" @redo="redo" @enter-batch="batch.enter" @exit-batch="batch.exit"
      @select-all="toggleAll" @invert="batch.invert" @remove-selected="removeSelected" @remove-range="removeStepRange" @delete-segment="deleteSegment"
      @marker="insert(true, null)" @copy-segment="(from, to, count, gap) => rotation.copySegment(from, to, count, gap)"
      @apply-timing="emit('applyTiming', $event)" @copy-loop="copyLoop" />
    <p v-if="!rows.length">输出轴为空。选择配队方案可载入预设轴。</p>
    <ResourceAnomalyBar v-if="rows.length" :data="result.resourceAnomalies" :names="names" @locate="locateRow" />
    <div ref="viewport" class="rotation-viewport" :class="{ 'is-virtual': virtual }"
      :style="{ '--rotation-row': `${rowHeight}px`, '--rotation-followup': `${followHeight}px` }" :tabindex="virtual ? 0 : undefined"
      :aria-label="virtual ? '滚动查看输出轴' : undefined" @scroll.passive="queueMeasure">
      <AxisRotationTable v-if="desktop && rows.length" :rows="rows" :visible="visible" :before="before" :after="after"
          :members="members" :names="names" :row-mode="rowMode" :row-skills="rowSkills" :derived-for="followUpSummary"
          :derived-title="followUpTitle" :highlighted-key="activeHighlightedKey" :last-edited-key="lastEditedKey"
          :batch-mode="batch.batchMode.value" :selected-keys="batch.selectedKeys.value" :all-selected="batch.allSelected.value"
          :timer-display="timerDisplay" :timer-to-actual="timerToActual" :countdown="countdown"
          :anomaly-for="rowIndex => ({ items: result.resourceAnomalies?.byRow?.[rowIndex] ?? [], gen: result.resourceAnomalies?.genRows?.[rowIndex] ?? [] })"
          @inspect="inspect" @edit-event="openEvent"
          @update="updateRow" @action="onEdit" @open-follow-up="openFollowUp"
          @toggle-select="(key, checked, shift) => batch.toggle(key, checked, shift)" @toggle-all="toggleAll" />
      <ol v-else-if="rows.length" class="rotation-cards" aria-label="输出轴步骤" @focusin="focusTime" @focusout="blurTime">
        <li v-if="before" aria-hidden="true" :style="{ height: `${before}px` }"></li>
        <template v-for="item in visible" :key="item.key">
          <AxisRowCard v-if="item.kind === 'row'" :row="item.row" :names="names" :skills="rowSkills(item.row)"
            :mode="rowMode(item.row)" :description="rowCardDescription(item.row)" :derived="followUpSummary(item.row)" :row-count="rows.length"
            :anomaly="{ items: result.resourceAnomalies?.byRow?.[item.row.rowIndex] ?? [], gen: result.resourceAnomalies?.genRows?.[item.row.rowIndex] ?? [] }"
            :highlighted="activeHighlightedKey === item.key" :last-edited="lastEditedKey === item.key"
            :batch-mode="batch.batchMode.value" :selected="batch.selectedKeys.value.has(item.key)"
            :order-group="item.orderGroup" :order-count="item.orderCount" :order-position="item.orderPosition" :order-edge="item.orderEdge" :order-title="item.orderTitle"
            :timer-display="timerDisplay" :timer-to-actual="timerToActual" :countdown="countdown"
            @inspect="openRow(item.row)" @edit-event="openEvent(item.row)"
            @update="(field, value) => updateRow(item.key, field, value)" @action="action => onEdit(action, item.row)"
            @toggle-select="(key, checked, shift) => batch.toggle(key, checked, shift)" />
          <AxisFollowUpCard v-else :item="item" :names="names" @open="openFollowUp" />
        </template>
        <li v-if="after" aria-hidden="true" :style="{ height: `${after}px` }"></li>
      </ol>
    </div>
    <RowBreakdownDrawer ref="drawer" @health="openHealth" :row="inspected" :row-key="inspectedKey" :names="names" :members="members" :skill="inspectedSkill" :selected-hit="selectedHit"
      :follow-up="selectedFollowUp" :follow-up-kind="selectedFollowUpKind" :unknown-group="selectedUnknown" :follow-up-summary="inspected ? followUpSummary(inspected) : null"
      :apply-segment="(field, value) => updateRow(inspectedKey, field, value)"
      :segment-overrides="segmentOverrides" :save-segment-override="saveSegmentOverride" :reset-segment-override="resetSegmentOverride"
      :clear-segment-overrides="clearSegmentOverrides" :export-segment-overrides="exportSegmentOverrides" :import-segment-overrides="importSegmentOverrides"
      :show-shaoguang-summary="desktop && editContext?.settings.resource.shaoguang" :zone-labels="zoneLabels"
      :edit-context="editContext" :buff-window-history="result.buffWindowHistory ?? []"
      :resource-ledger="result.resourceStateLedger ?? []" :resource-rules="resourceRules" :apply-resource-rules="applyResourceRules"
      :save-row-state="applyOverrides" :apply-axis-inputs="applyAxisInputs" :form-dirty="rowFormDirty"
      :buff-states="buffStates ?? editContext?.settings.states" @buff-state-change="applyHitBuffStates"
      @closed="inspectedKey = selectedHit = selectedFollowUp = selectedFollowUpKind = selectedUnknown = null; rowFormDirty = false; buffStates = null"
      @locate-row="rowIndex => locateRow(rowIndex)">
      <div v-if="desktop && inspected" class="axis-toolbar">
        <button type="button" @click="insert(false)">行后插入动作</button>
        <button type="button" @click="insert(true)">行后加进战标记</button>
      </div>
      <RowOverrideForm v-if="editContext" ref="rowForm" :key="inspectedKey" v-bind="editContext"
        :zone-labels="zoneLabels" :members="members" :apply="applyOverrides" :save-resources="saveResources"
        :buff-windows="result.buffWindowHistory ?? []" :hits="inspected.hits" :names="names"
        :row-index="inspected.rowIndex"
        :resource-deltas="inspectedResourceDeltas" :same-skill-steps="sameSkillSteps"
        :skill-name="inspectedSkill ? skillDescription(inspectedSkill) : ''"
        @locate-row="rowIndex => locateRow(rowIndex)" @dirty-change="rowFormDirty = $event" @edit-loadout="editLoadout" @insert-event="openEventBefore" @buff-states-change="changeBuffStates">
        <template v-if="editContext.settings.resource.blaze">
          <BlazeLedger v-for="(trace, index) in inspected.blaze" :key="index" :trace="trace" :can-spend="editContext.settings.blazeRule.canSpend" />
          <p v-if="!inspected.blaze.length">引擎未记录本行的焰光结算。</p>
        </template>
        <template v-else-if="editContext.settings.resource.shaoguang">
          <ShaoguangLedger v-if="inspected.shaoguang" :ledger="inspected.shaoguang" :names="names" @jump="(rowIndex, hitIndex) => inspectHit(rowIndex, hitIndex, false)" />
          <p v-else>引擎未记录本行的韶光结算。</p>
        </template>
      </RowOverrideForm>
    </RowBreakdownDrawer>
    <AxisHealthPanel ref="panel" @locate="locateIssue" />
    <AxisEventDialog ref="eventDialog" :members="members" :apply="saveEvent" :target-options="targetOptions" />
  </section>
</template>
