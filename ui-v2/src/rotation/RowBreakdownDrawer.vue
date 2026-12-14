<script setup>
import { computed, ref, watch } from 'vue'
import SpectroApplications from './SpectroApplications.vue'
import SkillOriginal from './SkillOriginal.vue'
import SkillDamageSegments from './SkillDamageSegments.vue'
import SkillSegmentTable from './SkillSegmentTable.vue'
import SkillSegmentPlanEditor from './SkillSegmentPlanEditor.vue'
import SkillSegmentFrameEditor from './SkillSegmentFrameEditor.vue'
import RowAxisInputs from './RowAxisInputs.vue'
import ResourceFlowSection from './ResourceFlowSection.vue'

import HitBreakdown from './HitBreakdown.vue'
import { selectHitFactors, selectSegmentDamageSummary } from './rowBreakdown.js'
import { skillOptionLabel, skillDescription } from './skillOptions.js'
import { formatDamage } from '../format/damage.js'

const props = defineProps({ row: Object, rowKey: [Number, String], names: Map, members: { type: Array, default: () => [] }, selectedHit: Number, skill: Object, showShaoguangSummary: Boolean,
  followUp: Object, followUpKind: String, unknownGroup: Object, followUpSummary: Object, applySegment: Function,
  // 技能帧表的本地覆盖（parallel/skill-segments-frame-editor）：所有有 hits 的技能都能编辑，不限于已有 segments 的 4 条。
  segmentOverrides: Object, saveSegmentOverride: Function, resetSegmentOverride: Function, clearSegmentOverrides: Function,
  exportSegmentOverrides: Function, importSegmentOverrides: Function,
  // ★ resource-buff-editing：资源流转 / Buff 流转 / 快捷轴级输入（三者都是只读台账 + 显式写入）。
  editContext: Object, buffWindowHistory: { type: Array, default: () => [] }, resourceLedger: { type: Array, default: () => [] },
  resourceRules: Object, applyResourceRules: Function, formDirty: Boolean, zoneLabels: { type: Object, default: () => ({}) },
  saveRowState: Function, applyAxisInputs: Function, buffStates: { type: Object, default: () => ({}) } })
const emit = defineEmits(['closed', 'health', 'locateRow', 'buffStateChange'])
const drawer = ref(null)
const resourceFlow = ref(null)
function confirmLeave() {
  return !(resourceFlow.value?.dirty || props.formDirty) || globalThis.confirm('本行有未保存的改动。放弃改动并离开本行吗？')
}
const frameEditorOpen = ref(false)
const frameStatus = ref('')
// 覆盖键 = `chr|code`（与 skillSegmentOverrides.js 同一口径）；没有覆盖 ⇒ null（读 data 原始段表）。
const segmentOverride = computed(() => {
  if (!props.row || !props.skill?.id || !props.segmentOverrides) return null
  return props.segmentOverrides[`${props.row.chr}|${props.skill.id}`] ?? null
})
watch(() => [props.row?.rowIndex, props.row?.chr, props.skill?.id], () => { frameEditorOpen.value = false; frameStatus.value = '' })
function resetFrameOverride() {
  const message = props.resetSegmentOverride?.(props.row.chr, props.skill.id) ?? ''
  frameStatus.value = message || '已恢复默认帧表（删除本机覆盖，重新读取 data 原始段表）'
}
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 6 })
// 段模式伤害汇总：`段1伤害 X + 段2伤害 Y = 本行总直伤 Z`；旧聚合模式为 null，不渲染该汇总，改由分段表显示 row.direct 直伤聚合总值。
const segmentSummary = computed(() => selectSegmentDamageSummary(props.row))
const rowTitle = computed(() => {
  if (!props.row) return ''
  const actor = props.names.get(props.row.chr) ?? props.row.chr
  const skill = props.skill ? skillOptionLabel(props.skill) : props.row.skill
  return `第 ${props.row.rowIndex + 1} 步 · ${actor} · ${skill}`
})
// 技能类型（伤害类型）与施放类型分开标；都取引擎命中的实际记录，缺记录不补造。
const skillTypes = computed(() => props.row?.hits?.[0]?.detail?.types ?? (props.skill?.type ? [props.skill.type] : []))
const castTypes = computed(() => props.row?.hits?.[0]?.detail?.castTypes ?? skillTypes.value)
// 派生命中一律用这一笔自己的快照，不用来源行的类型/Buff/资源代替。
const hitTypes = computed(() => props.followUp?.detail?.types ?? (props.followUp?.type ? [props.followUp.type] : []))
const hitCasts = computed(() => props.followUp?.detail?.castTypes ?? [])
// ★ C704：手动加入"响应派生技能"的轴行 —— 引擎会拒绝直伤（`detail.respDerived`），这里把原因显示给人看。
const respDerivedNote = computed(() => props.row?.hits?.map(hit => hit.detail?.respDerived).find(Boolean) ?? null)
const followUpDetail = computed(() => props.followUp ? { ...props.followUp, factors: selectHitFactors(props.followUp) } : null)
let restore
watch([() => props.selectedHit, () => props.row?.rowIndex], ([index]) => {
  if (index == null) return
  const hit = drawer.value?.querySelector('[data-selected-hit]')
  hit?.focus({ preventScroll: true })
  hit?.scrollIntoView?.({ block: 'start' })
}, { flush: 'post' })
function open(onClose) {
  restore = onClose
  if (!drawer.value.open) drawer.value.showModal()
  drawer.value.scrollTop = 0
}
function restoreFocus() {
  emit('closed')
  const callback = restore
  restore = null
  callback?.()
}
function close(onClose, confirmed = false) {
  if (!confirmed && !confirmLeave()) return false
  if (onClose) restore = onClose
  drawer.value.close()
  return true
}
defineExpose({ open, close, confirmLeave, isOpen: () => drawer.value.open })
</script>

<template>
  <dialog ref="drawer" class="breakdown-drawer" aria-labelledby="breakdown-title" @close="restoreFocus" @cancel.prevent="close()" @click.self="close()"
    @keydown.ctrl.z.stop @keydown.ctrl.y.stop>
    <header class="drawer-header">
      <h2 id="breakdown-title">{{ followUp ? '派生命中' : unknownGroup ? '来源未确认' : '行检查器' }}</h2>
      <button v-if="row && !followUp" type="button" data-inspector-health @click="emit('health')">轴体检</button>
      <button type="button" autofocus @click="close()">关闭</button>
    </header>
    <section v-if="followUp" class="breakdown-followup" aria-label="派生命中详情">
      <h3>派生命中 · {{ followUp.name || followUp.sid }} · {{ formatDamage(followUp.dmg) }}</h3>
      <p>{{ format.format(followUp.t) }} 秒 · {{ names.get(followUp.chr) ?? followUp.chr }} · {{ followUpKind === 'auto' ? '引擎记录的自动派生' : '同一次施放的追加段' }}</p>
      <p class="hit-types">
        <span>伤害类型 <b data-hit-types>{{ hitTypes.join(' / ') || '未记录' }}</b></span>
        <span>施放类型 <b data-hit-casts>{{ hitCasts.join(' / ') || '未记录' }}</b></span>
      </p>
      <p v-if="followUp.tag" class="hit-tag">机制标记：{{ followUp.tag }}</p>
      <HitBreakdown :hit="followUpDetail" title="这一击的结算" explicit-missing :zone-labels="zoneLabels" />
      <p v-if="row" class="source-row">来源行：第 {{ row.rowIndex + 1 }} 步 · {{ names.get(row.chr) ?? row.chr }} · {{ skill ? skillOptionLabel(skill) : row.skill }} · 释放于 {{ format.format(row.t) }} 秒<template v-if="castTypes.length"> · 来源施放类型 {{ castTypes.join(' / ') }}</template>。以上只作定位，本页的类型、Buff 与资源均取这一笔自己的快照。</p>
    </section>
    <section v-else-if="unknownGroup" class="breakdown-followup" aria-label="来源未确认的命中">
      <h3>来源未确认的自动命中</h3>
      <p>{{ format.format(unknownGroup.second) }} 秒起 · {{ unknownGroup.hits.length }} 笔 · 合计 {{ formatDamage(unknownGroup.total) }}</p>
      <p>引擎账本没有记录这些命中的来源轴行，因此不计入任何施放行汇总。</p>
      <ul class="unknown-hits">
        <li v-for="hit in unknownGroup.hits" :key="hit.idx">{{ format.format(hit.t) }} 秒 · {{ names.get(hit.chr) ?? hit.chr }} · {{ hit.name || hit.code }} · {{ formatDamage(hit.dmg) }}</li>
      </ul>
    </section>
    <template v-else-if="row">
      <p class="drawer-row-summary">
        <span class="drawer-row-title" :title="rowTitle">{{ rowTitle }}</span>
        <span class="drawer-row-time">{{ format.format(row.t) }} 秒</span>
      </p>
      <p v-if="row.skill !== '进战'" class="skill-types">
        <span>技能类型 <b data-skill-types>{{ skillTypes.join(' / ') || '未记录' }}</b></span>
        <span>施放类型 <b data-cast-types>{{ castTypes.join(' / ') || '未记录' }}</b></span>
      </p>
      <SpectroApplications v-if="row.spectroApplications.length" :applications="row.spectroApplications" />
      <SkillOriginal :key="`${row.rowIndex}:${row.chr}:${row.skill}`" :actor="names.get(row.chr) ?? row.chr" :code="row.skill" :skill="skill" />
      <SkillDamageSegments v-if="skill?.hits?.length" :key="`damage-seg:${row.rowIndex}:${row.chr}:${row.skill}`" :skill="skill" :row="row" />
      <div v-if="skill?.hits?.length" class="seg-frame-entry">
        <button type="button" :aria-expanded="frameEditorOpen" data-seg-frame-toggle @click="frameEditorOpen = !frameEditorOpen">编辑技能帧表</button>
        <span class="seg-frame-state" :data-has-override="segmentOverride ? 'yes' : 'no'">{{ segmentOverride ? '已保存本机帧表' : '使用 data 原始帧表' }}</span>
        <button v-if="segmentOverride" type="button" data-seg-frame-reset @click="resetFrameOverride">恢复默认帧表</button>
      </div>
      <p v-if="frameStatus" class="seg-frame-entry-status" role="status">{{ frameStatus }}</p>
      <SkillSegmentFrameEditor v-if="frameEditorOpen && skill?.hits?.length" :key="`frame:${row.chr}:${skill.id}`"
        :chr="row.chr" :skill="skill" :override="segmentOverride" :save="saveSegmentOverride" :reset="resetSegmentOverride"
        :clear-all="clearSegmentOverrides" :export-all="exportSegmentOverrides" :import-all="importSegmentOverrides" @close="frameEditorOpen = false" />
      <SkillSegmentPlanEditor v-if="skill?.segments?.steps?.length" :row="row" :skill="skill" :apply="applySegment" />
      <SkillSegmentTable :key="`seg:${row.chr}:${row.skill}`" :skill="skill" />
    </template>
    <slot v-if="!followUp && !unknownGroup" />
    <!-- ★ resource-buff-editing：本行的轴级输入快捷框（穗穗 芳菲信/间隔）→ 写回轴级 axisInputs -->
    <RowAxisInputs v-if="row && !followUp && !unknownGroup && editContext?.settings?.axisQuickInputs?.length"
      :key="rowKey ?? row.rowIndex" :inputs="editContext.settings.axisQuickInputs" :hint="editContext.settings.manualHint" :apply="applyAxisInputs" />
    <details v-if="row && !followUp && !unknownGroup && editContext?.settings" class="resource-advanced">
      <summary>查看资源明细（高级）</summary>
      <ResourceFlowSection
        ref="resourceFlow" :key="rowKey ?? row.rowIndex" :settings="editContext.settings"
        :row-index="row.rowIndex" :records="resourceLedger" :names="names" :save="saveRowState"
        :anomalies="editContext.settings.resourceAnomalies ?? []" :gen="editContext.settings.resourceGenRows ?? []"
        :fixes="editContext.settings.resourceFixes" :apply="saveRowState" :skill="row.skill"
        :rules="resourceRules" :apply-rules="applyResourceRules" :skill-name="skill ? skillDescription(skill) : ''"
        :rule-visible="!!(editContext.settings.trackedResource?.unknownGain && resourceRules)"
        @locate="rowIndex => emit('locateRow', rowIndex)" />
    </details>

    <template v-if="row && !followUp">
      <p>本行直伤 {{ formatDamage(row.direct) }}</p>
      <p v-if="respDerivedNote" class="resp-derived-note" data-resp-derived>
        ⚠ {{ respDerivedNote.why }}（响应来源：{{ respDerivedNote.owner }} · {{ respDerivedNote.skill }}）
      </p>
      <p v-if="followUpSummary" class="followup-summary">
        释放后派生 {{ followUpSummary.count }} 笔 · 合计 {{ formatDamage(followUpSummary.total) }} · 至第 {{ format.format(followUpSummary.until) }} 秒<template v-if="followUpSummary.auto">（自动协同 {{ followUpSummary.auto }} 笔）</template><template v-if="followUpSummary.attach">（同次施放追加 {{ followUpSummary.attach }} 笔）</template>
      </p>
      <p v-if="row.skill === '进战'">此行记录进战时刻，供原版进战机制判定。</p>
      <p v-else-if="!row.hits.length">原版账本未归属命中到此行。</p>
      <HitBreakdown v-for="(hit, index) in row.hits" :key="hit.idx ?? index" :hit="hit"
        :title="`命中 ${index + 1} · ${hit.name || '命中记录'} · ${formatDamage(hit.dmg)}`"
        :segment-summary="segmentSummary" :zone-labels="zoneLabels"
        :buff-groups="editContext?.settings.buffs" :buff-states="buffStates" :buff-windows="buffWindowHistory"
        :members="members" :names="names" @buff-state-change="states => emit('buffStateChange', states)"
        @locate-row="rowIndex => emit('locateRow', rowIndex)" @edit-loadout="owner => emit('editLoadout', owner)"
        :data-selected-hit="index === selectedHit ? '' : undefined" :tabindex="index === selectedHit ? -1 : undefined"
        :show-shaoguang="!showShaoguangSummary || !hit.shgSpend">
        <button v-if="index === selectedHit" type="button" @click="drawer.scrollTop = 0">回到本行设置</button>
      </HitBreakdown>
    </template>
  </dialog>
</template>

<style scoped>
.breakdown-drawer {
  position: fixed; inset: 0 0 0 auto; margin: 0; width: min(48rem, calc(100vw - 20rem)); max-width: 100%;
  height: 100dvh; max-height: 100dvh; padding: 1rem; overflow: auto; overscroll-behavior: contain;
  background: var(--background); color: var(--text); border: 1px solid var(--line);
}
.breakdown-drawer::backdrop { background: rgb(0 0 0 / 58%); }
.breakdown-hit[data-selected-hit] { outline: 1px solid var(--accent); outline-offset: -1px; }
.skill-types, .hit-types { display: flex; flex-wrap: wrap; gap: .2rem .9rem; padding: .35rem .5rem; background: var(--surface); border-radius: .4rem; }
.drawer-row-summary { display: flex; align-items: baseline; gap: .75rem; min-width: 0; }
.drawer-row-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.drawer-row-time { flex: none; font-variant-numeric: tabular-nums; white-space: nowrap; }
.skill-types b, .hit-types b { font-weight: 650; color: var(--text); }
.breakdown-followup { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-inline-start: 3px solid var(--accent); overflow-wrap: anywhere; }
.breakdown-followup h3 { margin-block: 0 .35rem; }
.breakdown-followup ul { margin-block: 0; padding-inline-start: 1.2rem; }
.hit-tag, .source-row { font-size: .82rem; color: var(--muted); }
.resp-derived-note { margin-block: .35rem; padding: .35rem .5rem; font-size: .85rem; color: var(--text); background: var(--surface); border-inline-start: 3px solid var(--accent); border-radius: .4rem; }
.followup-summary { color: var(--muted); }
.seg-frame-entry { display: flex; flex-wrap: wrap; gap: .35rem .6rem; align-items: center; margin-block: .5rem; }
.seg-frame-entry .seg-frame-state { font-size: .78rem; color: var(--muted); }
.seg-frame-entry .seg-frame-state[data-has-override='yes'] { color: var(--text); }
.seg-frame-entry-status { margin: 0 0 .3rem; font-size: .8rem; color: var(--muted); }
.resource-advanced { margin-block: .65rem; padding: .5rem .7rem; border: 1px solid var(--line); border-radius: .4rem; background: var(--surface); }
.resource-advanced > summary { cursor: pointer; color: var(--muted); font-size: .84rem; }
.buff-raw-details > summary { cursor: pointer; font-size: .84rem; color: var(--muted); }
@media (max-width: 1023px) {
  .breakdown-drawer { inset: auto 0 0; width: 100%; height: 72dvh; border-radius: .8rem .8rem 0 0; }
}
</style>