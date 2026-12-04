<script setup>
import { computed, ref, watch } from 'vue'
import BlazeControls from './BlazeControls.vue'
import RowBuffOverrides from './RowBuffOverrides.vue'
import TrackedResource from './TrackedResource.vue'
import ResourceRuleEditor from './ResourceRuleEditor.vue'
import ResourceAutoReadout from './ResourceAutoReadout.vue'
import { mergeResourceDraft, resourceDraft } from './resourceDraft.js'

const props = defineProps({ row: Object, settings: Object, apply: Function, saveResources: Function,
  resourceRules: Object, applyResourceRules: Function, zoneLabels: Object })
const draft = ref({})
const error = ref('')
const resourceError = ref('')
const resourceStatus = ref('')
const resourceEdits = computed(() => resourceDraft(draft.value))
watch(resourceEdits, () => { resourceError.value = '' }, { flush: 'sync' })
const trackedEdits = computed(() => mergeResourceDraft(props.row, resourceEdits.value).resourceOverrides ?? props.row.resourceOverrides)
const overrides = computed(() => draft.value.buffStates ?? props.settings.states)
const resource = computed(() => props.settings.resource)
const manualResource = ref(Number(props.row.res) > 0)
watch(() => props.row.res, value => {
  if (!Object.hasOwn(draft.value, 'res')) manualResource.value = Number(value) > 0
})
const conditionText = computed(() => Object.entries(props.row.cond ?? {}).map(([key, value]) => `${key}=${value}`).join(' '))
const flags = [
  ['flag', '满足前置／条件'], ['skipBuffs', '关闭本行触发的 Buff'],
  ['skipEffects', '关闭本行附加效应'], ['skipUtility', '关闭本行治疗／护盾等辅助效果'],
]

function toggleResource(event) {
  const { used, cap } = resource.value
  manualResource.value = event.target.checked
  draft.value.res = manualResource.value ? String(Math.max(1, Math.min(cap, used || cap))) : '0'
}

function saveResourceEdits(sameSkill) {
  resourceStatus.value = ''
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

function submit() {
  error.value = props.apply(mergeResourceDraft(props.row, draft.value))
  if (!error.value) {
    if (Object.hasOwn(draft.value, 'res')) manualResource.value = Number(draft.value.res) > 0
    draft.value = {}
    resourceError.value = ''
    resourceStatus.value = ''
  }
}
</script>

<template>
  <details class="row-settings" open>
    <summary>本行设置</summary>
    <form @submit.prevent="submit">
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
            <input type="number" min="1" step="1" :value="draft.times ?? row.times ?? 1" @input="draft.times = $event.target.value">
          </label>
          <label v-if="!settings.trackedResource && resource.auto" class="row-check">
            <input type="checkbox" :checked="manualResource" @change="toggleResource"> 手填{{ resource.label }}
          </label>
          <ResourceAutoReadout v-if="!settings.trackedResource && resource.auto && !manualResource"
            :values="resource.manual === false ? [['实际使用', resource.used, '层']] : []" />
          <label v-if="!settings.trackedResource && (!resource.blaze || resource.blazeMult) && (!resource.shaoguang || manualResource)"
            :title="resource.blaze ? undefined : resource.hint">{{ resource.blaze ? '资源列焰光（额外倍率）' : resource.label }}{{ resource.auto && !manualResource ? '（自动）' : '' }}
            <input type="number" min="0" step="1" :max="resource.cap" :disabled="resource.auto && !manualResource"
              :value="draft.res ?? row.res ?? 0" @input="draft.res = $event.target.value">
          </label>
          <label v-if="!settings.trackedResource && !resource.shaoguang && !resource.blaze">消耗（留空自动）
            <input type="number" min="0" step="1" placeholder="自动" :value="draft.spend ?? row.spend ?? ''"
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
        <div class="resource-save">
          <button type="button" :disabled="!Object.keys(resourceEdits).length" @click="saveResourceEdits(false)">保存资源到本行</button>
          <button type="button" :disabled="!Object.keys(resourceEdits).length" @click="saveResourceEdits(true)">保存资源到同技能行</button>
        </div>
        <p>同技能行仅指当前方案内同一角色、同一技能的已有行。</p>
        <p v-if="resourceError" role="alert" class="row-settings-error">{{ resourceError }}</p>
        <p v-else-if="resourceStatus && !Object.keys(resourceEdits).length" role="status">{{ resourceStatus }}</p>
        <slot v-if="resource.shaoguang || resource.blaze" />
      </fieldset>
      <ResourceRuleEditor v-if="settings.trackedResource?.unknownGain && resourceRules" :skill="row.skill" :rules="resourceRules" :apply="applyResourceRules" />
      <fieldset>
        <legend>前置与条件</legend>
        <div class="row-inputs">
          <label>前置{{ settings.manualHint?.what ? ` · ${settings.manualHint.what}` : '' }}
            <input type="number" min="0" step="1" :value="draft.pre ?? row.pre ?? 0" @input="draft.pre = $event.target.value">
          </label>
          <label v-for="field in settings.fields" :key="field.row" :title="field.note">{{ field.label }}
            <input type="number" :min="field.min" :max="field.max" :step="field.type === 'int' ? 1 : 'any'"
              :value="draft.fields?.[field.row] ?? row[field.row] ?? field.def ?? ''"
              @input="(draft.fields ??= {})[field.row] = $event.target.value">
          </label>
        </div>
        <p>{{ settings.manualHint?.note || '原版有对应前置规则时才读取前置数值。' }}</p>
        <label>条件
          <input type="text" placeholder="例如 彤华=60" :value="draft.cond ?? conditionText" @input="draft.cond = $event.target.value">
        </label>
        <p v-if="settings.conditionKeys.length">本行术语 {{ settings.conditionKeys.join('、') }}</p>
        <p>多个条件用空格分隔。行内数值覆盖全轴同名条件。两处都留空时，条件门可按「满足」判定。已开启的 Buff 按原版窗口结算。</p>
        <label v-for="[key, label] in flags" :key="key" class="row-check">
          <input type="checkbox" :checked="draft[key] ?? !!row[key]" @change="draft[key] = $event.target.checked"> {{ label }}
        </label>
      </fieldset>
      <RowBuffOverrides :groups="settings.buffs" :states="overrides" :zone-labels="zoneLabels" @change="draft.buffStates = $event" />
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
</style>
