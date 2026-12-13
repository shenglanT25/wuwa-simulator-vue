<script setup>
import { computed, ref, watch } from 'vue'
import AxisStartFields from './AxisStartFields.vue'
import RowConditions from './RowConditions.vue'
import BlazeControls from './BlazeControls.vue'
import RowBuffOverrides from './RowBuffOverrides.vue'
import BuffFlowGraph from './BuffFlowGraph.vue'
import TrackedResource from './TrackedResource.vue'
import ResourceAutoReadout from './ResourceAutoReadout.vue'
import { mergeResourceDraft, resourceDraft } from './resourceDraft.js'
import { resourceKindLabel } from './resourceFlow.js'
import { buildBuffFlowGraph } from './buffFlowGraph.js'

const props = defineProps({ row: Object, settings: Object, apply: Function, saveResources: Function,
  zoneLabels: Object, buffWindows: { type: Array, default: () => [] }, hits: { type: Array, default: () => [] },
  names: { type: Map, default: () => new Map() }, skillName: String, rowIndex: Number })
const emit = defineEmits(['locateRow', 'dirty-change'])
const draft = ref({})
const dirty = computed(() => Object.keys(draft.value).length > 0)
watch(dirty, pending => emit('dirty-change', pending), { immediate: true })
defineExpose({ dirty })
const error = ref('')
const resourceError = ref('')
const resourceStatus = ref('')
const resourceEdits = computed(() => resourceDraft(draft.value))
watch(resourceEdits, () => { resourceError.value = '' }, { flush: 'sync' })
const trackedEdits = computed(() => mergeResourceDraft(props.row, resourceEdits.value).resourceOverrides ?? props.row.resourceOverrides)
const overrides = computed(() => draft.value.buffStates ?? props.settings.states)
const buffGraph = computed(() => buildBuffFlowGraph({ row: { ...props.row, rowIndex: props.rowIndex ?? props.row.rowIndex },
  hits: props.hits, windows: props.buffWindows, groups: props.settings.buffs, states: overrides.value,
  names: props.names, zoneLabels: props.zoneLabels, skillName: props.skillName }))
function setBuffStates(states) {
  const saved = props.settings.states ?? {}
  const same = Object.keys(states).length === Object.keys(saved).length
    && Object.keys(states).every(key => states[key] === saved[key])
  if (same) delete draft.value.buffStates
  else draft.value.buffStates = states
}
function changeBuffState(id, value) {
  const states = { ...overrides.value }
  if (value === 'auto') delete states[id]
  else states[id] = value
  setBuffStates(states)
}
const resource = computed(() => props.settings.resource)
const manualResource = ref(Number(props.row.res) > 0)
watch(() => props.row.res, value => {
  if (!Object.hasOwn(draft.value, 'res')) manualResource.value = Number(value) > 0
})
const flags = [
  ['flag', '满足前置／条件'], ['skipBuffs', '关闭本行触发的 Buff'],
  ['skipEffects', '关闭本行附加效应'], ['skipUtility', '关闭本行治疗／护盾等辅助效果'],
]
function toggleResource(event) {
  const { used, cap } = resource.value
  manualResource.value = event.target.checked
  draft.value.res = manualResource.value ? String(Math.max(1, Math.min(cap, used || cap))) : '0'
}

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
  resourceStatus.value = sameSkill ? `已应用到 ${result.count} 行并重算` : '已应用到本行并重算'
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
      <BuffFlowGraph :graph="buffGraph" :states="overrides"
        @buff-state="changeBuffState" @locate="rowIndex => emit('locateRow', rowIndex)" />
      <fieldset>
        <legend>倍率与资源</legend>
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
            <input type="checkbox" :checked="manualResource" @change="toggleResource"> 手填{{ resource.label }}
          </label>
          <ResourceAutoReadout v-if="!settings.trackedResource && resource.auto && !manualResource"
            :values="resource.manual === false ? [['实际使用', resource.used, '层']] : []" />
          <label v-if="!settings.trackedResource && (!resource.blaze || resource.blazeMult) && (!resource.shaoguang || manualResource)"
            :title="resource.blaze ? undefined : resource.hint">{{ resource.blaze ? '资源列焰光（额外倍率）' : resource.label }}{{ resource.auto && !manualResource ? '（自动）' : '' }}<span class="res-kind" data-res-kind>{{ resourceKindLabel(resource.kind) }}</span>
            <input data-edit-resource type="number" min="0" step="1" :max="resource.cap" :disabled="resource.auto && !manualResource"
              :value="draft.res ?? row.res ?? 0" @input="draft.res = $event.target.value">
          </label>
          <label v-if="!settings.trackedResource && !resource.shaoguang && !resource.blaze && settings.spendUsable">消耗（本技能读取）
            <input data-edit-resource type="number" min="0" step="1" placeholder="自动" :value="draft.spend ?? row.spend ?? ''"
              @input="draft.spend = $event.target.value">
            <ResourceAutoReadout v-if="(draft.spend ?? row.spend ?? '') === ''" />
          </label>
        </div>
        <p v-if="settings.coopFollowUpCount">协同单段倍率仅覆盖本行的 {{ settings.coopFollowUpCount }} 个协同段，不改变非协同本体倍率。默认值为玩家口径、非官方确认值；留空恢复默认，0 表示协同单段伤害为 0。</p>
        <TrackedResource v-if="settings.trackedResource" :rule="settings.trackedResource" :record="settings.resourceRecord"
          :overrides="trackedEdits" @change="(key, value) => (draft.resourceOverrides ??= {})[key] = value" />
        <p v-else-if="resource.shaoguang">自动沿用本轴累积。手填 1–{{ resource.cap }} 层会替换当时的累积，再按手填量计入倍率并扣除。留空或填 0 恢复自动。此技能不读取「消耗」列。</p>
        <template v-else-if="resource.blaze">
          <BlazeControls :before="Object.hasOwn(draft, 'blazeBefore') ? draft.blazeBefore : row.blazeBefore"
            :spend="Object.hasOwn(draft, 'spend') ? draft.spend : (row.spend === '' ? null : row.spend)"
            :rule="settings.blazeRule" @change="(key, value) => draft[key] = value" />
          <p v-if="resource.blazeMult">资源列只增加倍率，不写入焰光池。手动消耗可与资源列同时使用。</p>
        </template>
        <template v-else>
          <p v-if="resource.auto && resource.used != null">上次结算使用 {{ resource.label }} {{ resource.used }} 点。</p>
          <p>消耗填 0 表示明确不消耗。资源与消耗仅在原版技能或机制读取时生效。</p>
        </template>
        <p v-if="settings.deadResourceOverrides?.length" data-legacy-resource role="note">
          本行不读取的旧资源覆盖：{{ settings.deadResourceOverrides.join('、') }}。
          <button type="button" data-clear-legacy-resource @click="clearLegacyResources">清除旧资源覆盖</button>
        </p>
        <div class="resource-save">
          <button type="button" :disabled="!Object.keys(resourceEdits).length" @click="saveResourceEdits(false, $event)">保存资源到本行</button>
          <button type="button" :disabled="!Object.keys(resourceEdits).length" @click="saveResourceEdits(true, $event)">保存资源到同技能行</button>
        </div>
        <p>同技能行仅指当前方案内同一角色、同一技能的已有行。</p>
        <p v-if="resourceError" role="alert" class="row-settings-error">{{ resourceError }}</p>
        <p v-else-if="resourceStatus && !Object.keys(resourceEdits).length" role="status">{{ resourceStatus }}</p>
        <slot v-if="resource.shaoguang || resource.blaze" />
      </fieldset>
      <fieldset>
        <legend>前置与条件</legend>
        <div class="row-inputs">
          <label v-if="settings.preUsable">前置{{ settings.manualHint?.what ? ` · ${settings.manualHint.what}` : '' }}
            <input type="number" min="0" step="1" :value="draft.pre ?? row.pre ?? 0" @input="draft.pre = $event.target.value">
          </label>
          <AxisStartFields v-if="settings.fields?.length" :row="row" :settings="settings" :edits="draft.fields"
            @change="(key, value) => (draft.fields ??= {})[key] = value" />
        </div>
        <p v-if="settings.preUsable">{{ settings.manualHint?.note || '原版有对应前置规则时才读取前置数值。' }}</p>
        <p v-else data-pre-hidden>本技能没有「前置」读者（引擎不读这一列），所以不显示前置输入。</p>
        <p v-if="(settings.deadFields ?? []).length" class="dead-fields" data-dead-fields role="note">
          本行还存着引擎<b>不读</b>的字段：{{ settings.deadFields.map(field => `${field.label} ${field.value}`).join('、') }}
          —— 它不改变任何数值（伤害 / 翾舞次数都不动），只是让状态列显示「手改」。
          <button type="button" data-clear-dead-fields @click="clearDeadFields">清除</button>
        </p>
        <p v-if="row.flag && !settings.preUsable" class="dead-flag-note" data-flag-reader-note role="note">
          「满足前置／条件」勾着：这一列<b>有</b>通用读者（视为获得 1 层同奏 + Buff 的「需要满足」门），
          所以不随上面一起清；只想去掉状态列的「手改」，请自己取消勾选后再「应用到本行并重算」。
        </p>
        <RowConditions :row="row" :settings="settings" :text="draft.cond" @change="draft.cond = $event" />
        <p>多个条件用空格分隔。行内数值覆盖全轴同名条件。两处都留空时，条件门可按「满足」判定。已开启的 Buff 按原版窗口结算。</p>
        <label v-for="[key, label] in flags" :key="key" class="row-check">
          <input type="checkbox" :checked="draft[key] ?? !!row[key]" @change="draft[key] = $event.target.checked"> {{ label }}
        </label>
      </fieldset>
      <RowBuffOverrides :groups="settings.buffs" :states="overrides" :zone-labels="zoneLabels" @change="setBuffStates" />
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
