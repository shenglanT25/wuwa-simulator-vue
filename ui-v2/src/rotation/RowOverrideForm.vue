<script setup>
import { computed, ref, watch } from 'vue'
import PreconditionPanel from './PreconditionPanel.vue'
import BlazeControls from './BlazeControls.vue'

import RowResourceSummary from './RowResourceSummary.vue'
import TrackedResource from './TrackedResource.vue'
import ResourceAutoReadout from './ResourceAutoReadout.vue'
import { mergeResourceDraft, resourceDraft } from './resourceDraft.js'



const props = defineProps({ row: Object, settings: Object, apply: Function, saveResources: Function,
  zoneLabels: Object, buffWindows: { type: Array, default: () => [] }, hits: { type: Array, default: () => [] },
  names: { type: Map, default: () => new Map() }, members: { type: Array, default: () => [] }, skillName: String, rowIndex: Number,
  resourceDeltas: { type: Array, default: () => [] }, sameSkillSteps: { type: Array, default: () => [] } })
const emit = defineEmits(['locateRow', 'dirty-change', 'editLoadout', 'insertEvent', 'buff-states-change'])
const draft = ref({})
const dirty = computed(() => Object.keys(draft.value).length > 0)
watch(dirty, pending => emit('dirty-change', pending), { immediate: true })

const error = ref('')
const resourceError = ref('')
const resourceStatus = ref('')
const resourceEdits = computed(() => resourceDraft(draft.value))
const scopeSteps = computed(() => props.sameSkillSteps.length ? props.sameSkillSteps : [Number(props.rowIndex ?? 0) + 1])
const scopeText = computed(() => scopeSteps.value.join('、'))
watch(resourceEdits, () => { resourceError.value = '' }, { flush: 'sync' })
const trackedEdits = computed(() => mergeResourceDraft(props.row, resourceEdits.value).resourceOverrides ?? props.row.resourceOverrides)
const overrides = computed(() => draft.value.buffStates ?? props.settings.states)

function setBuffStates(states) {
  const saved = props.settings.states ?? {}
  const same = Object.keys(states).length === Object.keys(saved).length
    && Object.keys(states).every(key => states[key] === saved[key])
  if (same) delete draft.value.buffStates
  else draft.value.buffStates = states
  emit('buff-states-change', states)
}
function changeBuffState(id, value) {
  const states = { ...overrides.value }
  if (value === 'auto') delete states[id]
  else states[id] = value
  setBuffStates(states)
}
defineExpose({ dirty, overrides, setBuffStates })
const resource = computed(() => props.settings.resource)
const resourceLabel = computed(() => props.settings.trackedResource?.label || resource.value.label || '资源')
const hasResource = computed(() => Boolean(props.settings.trackedResource || resource.value.cap || resource.value.blaze || resource.value.shaoguang || resourceLabel.value !== '资源'))
const manualResource = ref(Number(props.row.res) > 0)
const actualResourceDelta = computed(() => props.resourceDeltas.find(item => item.label === resourceLabel.value))
const resourceKindText = computed(() => ({ mult: '影响本行倍率', layers: '读取资源层数', gate: '作为前置条件' })[resource.value.kind] || '本行自动结算')
const resourceModeLabel = computed(() => props.settings.trackedResource ? '真实资源结算' : resource.value.auto ? (manualResource.value ? '手填' : '自动结算') : '本行读取')
const resourceUnit = computed(() => resource.value.shaoguang ? '层' : '点')
const resourceInputValue = computed(() => {
  if (resource.value.auto && !manualResource.value) return ''
  const value = draft.value.res
  return value !== undefined ? value : (props.row.res ?? 0)
})
const resourceHelp = computed(() => {
  if (!hasResource.value) return '本技能没有资源消耗或生成。'
  if (props.settings.trackedResource) return '按引擎真实资源结算：自动读取本轴累积，手填可覆盖释放前资源与实际消耗。'
  if (resource.value.blaze) return resource.value.hint || '【焰光】按本轴累积自动结算；手填可设置释放前余额与实际消耗。'
  if (resource.value.shaoguang) return '自动沿用本轴累积；手填会替换当时的累积，再按手填量计入倍率并扣除。'
  if (resource.value.auto) return manualResource.value
    ? `手填【${resourceLabel.value}】会替换本行自动累积值；0 表示本行明确不使用。保存后以摘要中的前后变化核对。`
    : `【${resourceLabel.value}】跟随本轴自动结算，不需要手填。上方摘要显示本次实际前后变化；切到手填可覆盖本行。`
  return resource.value.hint || `本技能会读取【${resourceLabel.value}】；填 0 表示本行明确不使用或消耗。`
})
const actualResourceText = computed(() => {
  const delta = actualResourceDelta.value
  if (!delta) return '本次没有资源变化。'
  return `本次实际：${Number(delta.before).toFixed(1)} → ${Number(delta.after).toFixed(1)}（${delta.badge}）`
})
watch(() => props.row.res, value => {
  if (!Object.hasOwn(draft.value, 'res')) manualResource.value = Number(value) > 0
})
function patchPrecondition(values) { Object.assign(draft.value, values) }
function toggleResource(event) {
  const { used, cap } = resource.value
  manualResource.value = event.target.checked
  draft.value.res = manualResource.value ? String(Math.max(1, Math.min(cap, used || cap))) : '0'
}
function setResourceValue(event) { draft.value.res = event.target.value }

function saveResourceEdits(sameSkill, event) {
  resourceStatus.value = ''
  resourceError.value = invalidNumberMessage(event?.currentTarget?.form?.querySelectorAll('[data-edit-resource]'))
  if (resourceError.value) return
  const edits = resourceEdits.value
  if (resource.value.blaze && edits.spend === '') {
    resourceError.value = '请填写手动消耗量，或切换为自动'
    return
  }
  const result = props.saveResources(edits, sameSkill)
  resourceError.value = result.error ?? ''
  if (resourceError.value || !result.count) return
  if (Object.hasOwn(resourceEdits.value, 'res')) manualResource.value = Number(resourceEdits.value.res) > 0
  for (const key of Object.keys(resourceEdits.value)) delete draft.value[key]
  resourceStatus.value = sameSkill ? `已应用到 ${result.count} 行（第 ${scopeText.value} 步）并重算` : `已应用到第 ${Number(props.rowIndex ?? 0) + 1} 步并重算`
}

function invalidNumberMessage(controls = []) {
  const invalid = [...controls].find(input => input.validity?.badInput || input.validity?.valueMissing)
  if (!invalid) return ''
  const label = invalid.getAttribute('aria-label') || invalid.labels?.[0]?.textContent.trim()
  invalid.focus()
  return `${label || '本行设置'}需要有效数值`
}
function submit(event) {
  error.value = invalidNumberMessage(event.currentTarget?.elements)
  if (error.value) return
  error.value = props.apply(mergeResourceDraft(props.row, draft.value))
  if (!error.value) {
    if (Object.hasOwn(draft.value, 'res')) manualResource.value = Number(draft.value.res) > 0
    draft.value = {}
    resourceError.value = ''
    resourceStatus.value = ''
  }
}

function clearDeadFields() {
  error.value = ''
  const keys = (props.settings.deadFields ?? []).map(field => field.key)
  if (!keys.length) return
  error.value = props.apply({ __clear: keys }) ?? ''
}

function clearLegacyResources() {
  resourceStatus.value = ''
  resourceError.value = props.apply({ __clearResourceOverrides: props.settings.deadResourceOverrides }) ?? ''
  if (!resourceError.value) resourceStatus.value = '已清除旧资源覆盖并重算'
}
</script>

<template>
  <details class="row-settings" open>
    <summary>本行设置</summary>
    <form novalidate @submit.prevent="submit">

      <RowResourceSummary :row="row" :settings="settings" :hits="hits" :deltas="resourceDeltas" :skill-name="skillName" editable>
        <div class="row-inputs">
          <label>倍率（%）
            <input type="number" min="0" step="any" :placeholder="`技能库 ${settings.mult}%`"
              :value="draft.mult ?? row.mult ?? ''" @input="draft.mult = $event.target.value">
          </label>
          <label v-if="settings.coopFollowUpCount">协同单段倍率（%）
            <input type="number" min="0" step="any" :placeholder="`玩家默认 ${settings.coopDefaultMult}%`"
              :value="draft.coopMult ?? row.coopMult ?? ''" @input="draft.coopMult = $event.target.value">
          </label>
          <label>次数
            <input data-row-times type="number" min="1" step="1" :value="draft.times ?? row.times ?? 1" @input="draft.times = $event.target.value">
          </label>
          <label v-if="!settings.trackedResource && resource.auto" class="row-check">
            <input type="checkbox" :checked="manualResource" @change="toggleResource"> 手填{{ resourceLabel }}
          </label>
          <ResourceAutoReadout v-if="!settings.trackedResource && resource.auto && !manualResource && resource.used != null"
            :values="[['本次实际使用', resource.used, resourceUnit]]" />
          <label v-if="hasResource && !settings.trackedResource && (!resource.blaze || resource.blazeMult) && (!resource.shaoguang || manualResource)"
            :title="resource.hint" :data-resource-label="resourceLabel">
            {{ resourceLabel }}（{{ resource.auto ? (manualResource ? '手填' : '自动') : '本行读取' }}）
            <span class="res-kind" data-res-kind>{{ resourceKindText }}</span>
            <input data-edit-resource type="number" min="0" step="1" :max="resource.cap"
              :disabled="resource.auto && !manualResource" :placeholder="resource.auto && !manualResource ? '自动' : undefined"
              :value="resourceInputValue" @input="setResourceValue">
          </label>
          <label v-if="hasResource && !settings.trackedResource && !resource.shaoguang && !resource.blaze && settings.spendUsable">消耗【{{ resourceLabel }}】（本技能读取）
            <input data-edit-resource type="number" min="0" step="1" placeholder="自动" :value="draft.spend ?? row.spend ?? ''"
              @input="draft.spend = $event.target.value">
            <ResourceAutoReadout v-if="(draft.spend ?? row.spend ?? '') === ''" />
          </label>
        </div>
        <p v-if="settings.coopFollowUpCount">协同单段倍率仅覆盖本行的 {{ settings.coopFollowUpCount }} 个协同段，不改变非协同本体倍率。默认值为玩家口径、非官方确认值；留空恢复默认，0 表示协同单段伤害为 0。</p>
        <div class="resource-mode-note" :data-resource-mode="resourceModeLabel">
          <b>{{ resourceLabel }} · {{ resourceModeLabel }}</b>
          <p>{{ resourceHelp }}</p>
          <p class="resource-actual">{{ actualResourceText }}</p>
        </div>
        <TrackedResource v-if="settings.trackedResource" :rule="settings.trackedResource" :record="settings.resourceRecord"
          :overrides="trackedEdits" @change="(key, value) => (draft.resourceOverrides ??= {})[key] = value" />
        <p v-else-if="resource.shaoguang">自动沿用本轴累积。手填 1–{{ resource.cap }} 层会替换当时的累积，再按手填量计入倍率并扣除。留空或填 0 恢复自动。此技能不读取「消耗」列。</p>
        <template v-else-if="resource.blaze">
          <BlazeControls :before="Object.hasOwn(draft, 'blazeBefore') ? draft.blazeBefore : row.blazeBefore"
            :spend="Object.hasOwn(draft, 'spend') ? draft.spend : (row.spend === '' ? null : row.spend)"
            :rule="settings.blazeRule" @change="(key, value) => draft[key] = value" />
          <p v-if="resource.blazeMult">资源列只增加倍率，不写入焰光池。手动消耗可与资源列同时使用。</p>
        </template>
        <p v-if="settings.deadResourceOverrides?.length" data-legacy-resource role="note">
          本行不读取的旧资源覆盖：{{ settings.deadResourceOverrides.join('、') }}。
          <button type="button" data-clear-legacy-resource @click="clearLegacyResources">清除旧资源覆盖</button>
        </p>
        <div class="resource-save">
          <button type="button" :disabled="!Object.keys(resourceEdits).length" @click="saveResourceEdits(false, $event)">仅应用到本行</button>
          <button type="button" :disabled="!Object.keys(resourceEdits).length" @click="saveResourceEdits(true, $event)">应用到同角色同技能行（{{ scopeSteps.length }} 行：第 {{ scopeText }} 步）</button>
        </div>
        <p>同技能行仅指当前方案内同一角色、同一技能的已有行。</p>
        <p v-if="resourceError" role="alert" class="row-settings-error">{{ resourceError }}</p>
        <p v-else-if="resourceStatus && !Object.keys(resourceEdits).length" role="status">{{ resourceStatus }}</p>
        <slot v-if="resource.shaoguang || resource.blaze" />
      </RowResourceSummary>
      <PreconditionPanel :row="row" :settings="settings" :draft="draft" @patch="patchPrecondition"
        @clear-dead="clearDeadFields" @insert-event="type => emit('insertEvent', type)" />

      <p v-if="error" role="alert" class="row-settings-error">{{ error }}</p>
      <button type="submit" :disabled="!Object.keys(draft).length">应用到本行并重算</button>
    </form>
  </details>
</template>

<style scoped>
.row-settings { margin-block: .65rem; }
summary { cursor: pointer; font-weight: 650; }
fieldset { min-width: 0; border: 1px solid var(--line); margin: .55rem 0; }
.row-inputs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem .6rem; }
label { display: grid; gap: .15rem; margin-block: .25rem; font-size: .85rem; }
input:not([type=checkbox]) { width: 100%; min-width: 0; background: var(--surface); color: inherit; border: 1px solid var(--line); border-radius: .35rem; }
.row-check { display: flex; align-items: center; gap: .35rem; }
p { margin: .25rem 0; font-size: .8rem; color: var(--muted); }
.resource-save { display: flex; flex-wrap: wrap; gap: .4rem; margin-block: .6rem .25rem; }
.resource-save button { min-height: 36px; }
.resource-mode-note { margin-block: .45rem; padding: .45rem .55rem; background: var(--background); border: 1px solid var(--line); border-radius: .35rem; }
.resource-mode-note b { color: var(--accent); font-size: .82rem; }
.resource-mode-note p { margin: .2rem 0 0; }
.resource-mode-note .resource-actual { color: var(--text); font-variant-numeric: tabular-nums; }
.row-settings-error { color: var(--danger, #ff9e95); }
.res-kind { margin-inline-start: .3rem; padding-inline: .25rem; border: 1px solid var(--line); border-radius: .25rem; font-size: .7rem; color: var(--muted); }
/* ★ suisui-outro-ui-cleanup（2026-12-12）：无读者的存量字段提示（可点「清除」）+ 「满足」有读者说明。 */
.dead-fields { margin: .3rem 0 0; padding: .35rem .5rem; display: flex; flex-wrap: wrap; gap: .35rem; align-items: center;
  font-size: .78rem; color: var(--text); border-inline-start: 3px solid var(--accent);
  background: var(--background); border-radius: .25rem; }
.dead-fields button { min-height: 26px; padding-inline: .5rem; }
.dead-flag-note { margin: .25rem 0 0; padding-inline-start: .45rem; font-size: .76rem; color: var(--muted);
  border-inline-start: 3px solid var(--line); }
</style>
