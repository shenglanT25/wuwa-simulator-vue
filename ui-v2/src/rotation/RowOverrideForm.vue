<script setup>
import { computed, ref, watch } from 'vue'
import BlazeControls from './BlazeControls.vue'
import RowBuffOverrides from './RowBuffOverrides.vue'
import TrackedResource from './TrackedResource.vue'
import ResourceRuleEditor from './ResourceRuleEditor.vue'
import ResourceAutoReadout from './ResourceAutoReadout.vue'
import RowResourceSection from './RowResourceSection.vue'
import { mergeResourceDraft, resourceDraft } from './resourceDraft.js'
import { resourceKindLabel } from './resourceFlow.js'

const props = defineProps({ row: Object, settings: Object, apply: Function, saveResources: Function,
  resourceRules: Object, applyResourceRules: Function, zoneLabels: Object })
// 「定位来源行」只在检查器里转成「打开那一行」——本组件不持有轴，只把行号抛上去。
const emit = defineEmits(['locateRow'])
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
// ★ resource-buff-editing：结构化条件编辑（术语 + 数值）。
//   轴行条件的**比较运算**由 Buff 声明侧（`DATA_BUFFS[].cond` 的 op/v）决定，行内只能给「这个术语当前的数值」
//   ⇒ 这里只做「术语 + 数值」，不摆一个会被忽略的运算符下拉（那是新造的假入口）。
//   `draft.cond` 仍是唯一提交口（序列化成引擎 `Engine.Cond.parse` 认的同一份文本）。
const conditionSource = computed(() => draft.value.cond ?? conditionText.value)
const conditionRows = computed(() => {
  if (draft.value.cond == null) return Object.entries(props.row.cond ?? {}).map(([key, value]) => ({ key, value: String(value) }))
  const out = []
  for (const token of String(draft.value.cond).split(/[;；,，、\s]+/)) {
    const match = token.match(/^(.*?)\s*(?:>=|<=|==|>|<|=|：|:)\s*(-?\d+(?:\.\d+)?)$/)
    if (match && match[1].trim()) out.push({ key: match[1].trim(), value: match[2] })
  }
  return out
})
const newTerm = ref('')
const newValue = ref('')
function writeConditions(rows) {
  draft.value.cond = rows.filter(row => row.key).map(row => `${row.key}=${row.value}`).join(' ')
}
function addCondition() {
  if (!newTerm.value || newValue.value === '') return
  const rows = conditionRows.value.filter(row => row.key !== newTerm.value)
  rows.push({ key: newTerm.value, value: String(newValue.value) })
  writeConditions(rows)
  newValue.value = ''
}
function removeCondition(index) {
  writeConditions(conditionRows.value.filter((_, i) => i !== index))
}
const flags = [
  ['flag', '满足前置／条件'], ['skipBuffs', '关闭本行触发的 Buff'],
  ['skipEffects', '关闭本行附加效应'], ['skipUtility', '关闭本行治疗／护盾等辅助效果'],
]
// ★ N3（2026-12-12）：轴行字段是**轴起手值** —— 引擎只读本角色第一条动作行。
//   非首行不再渲染输入框（禁止「填了却没有一点提示」的静默无效），并把本行已存的旧值点名列出
//   （旧轴兼容：值原样留在 row 上，不删不改，只是不再给新的输入口）。
const axisFieldValues = computed(() => (props.settings.fields ?? [])
  .map(field => ({ label: field.label, value: props.row?.[field.row], effective: props.settings.fieldsEffective?.[field.row] }))
  .filter(item => item.value !== undefined && item.value !== null && item.value !== '')
  // 与首行同值的旧值只是冗余，不点名（旧卡常有整列同值）；只有「本行与生效值不同」才算静默无效的风险。
  .filter(item => String(item.value) !== String(item.effective ?? '')))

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

// ★ suisui-outro-ui-cleanup（2026-12-12）：「清除」无读者的存量行字段（`settings.deadFields`）。
//   为什么单独一个函数而不是走 `draft`：这些字段**没有输入框**（按 `preUsable` 隐藏），draft 里永远不会
//   有它们的键 ⇒ 只能直接派发 `{ __clear: [...] }`（落点 `parseRowOverrides`，那边 fail-closed 复核读者）。
//   判据留在数据/引擎侧：UI 只把「引擎判定为无读者」的那几个键原样交上去，不自己判断谁能清。
function clearDeadFields() {
  error.value = ''
  const keys = (props.settings.deadFields ?? []).map(field => field.key)
  if (!keys.length) return
  error.value = props.apply({ __clear: keys }) ?? ''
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
            :title="resource.blaze ? undefined : resource.hint">{{ resource.blaze ? '资源列焰光（额外倍率）' : resource.label }}{{ resource.auto && !manualResource ? '（自动）' : '' }}<span class="res-kind" data-res-kind>{{ resourceKindLabel(resource.kind) }}</span>
            <input type="number" min="0" step="1" :max="resource.cap" :disabled="resource.auto && !manualResource"
              :value="draft.res ?? row.res ?? 0" @input="draft.res = $event.target.value">
          </label>
          <label v-if="!settings.trackedResource && !resource.shaoguang && !resource.blaze && settings.spendUsable">消耗（本技能读取）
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
      <!-- ★ resource-anomaly-consumption（2026-12-11）：资源生成/消耗/被动/异常收进一个分区，
           异常提示与解决操作集中在资源区顶部（不再散落在平铺表单里）。 -->
      <RowResourceSection :anomalies="settings.resourceAnomalies ?? []" :gen="settings.resourceGenRows ?? []"
        :fixes="settings.resourceFixes" :apply="apply" :skill="row.skill" :rules="resourceRules"
        :apply-rules="applyResourceRules" :rule-visible="!!(settings.trackedResource?.unknownGain && resourceRules)"
        @locate="(rowIndex) => emit('locateRow', rowIndex)" />
      <fieldset>
        <legend>前置与条件</legend>
        <div class="row-inputs">
          <label v-if="settings.preUsable">前置{{ settings.manualHint?.what ? ` · ${settings.manualHint.what}` : '' }}
            <input type="number" min="0" step="1" :value="draft.pre ?? row.pre ?? 0" @input="draft.pre = $event.target.value">
          </label>
          <!-- ★ N3：轴起手值只在本角色第一条动作行渲染。非首行给明确警告 —— 不许静默无效。 -->
          <template v-if="settings.fieldsActive">
            <label v-for="field in settings.fields" :key="field.row" :title="field.note">{{ field.label }}
              <input type="number" :min="field.min" :max="field.max" :step="field.type === 'int' ? 1 : 'any'"
                :value="draft.fields?.[field.row] ?? row[field.row] ?? field.def ?? ''"
                @input="(draft.fields ??= {})[field.row] = $event.target.value">
            </label>
          </template>
          <p v-else-if="(settings.fields ?? []).length" class="axis-fields-off" data-axis-fields-inactive role="note">
            轴起手值（{{ settings.fields.map(field => field.label).join('、') }}）只在
            <b>{{ settings.fieldsFirstRow > 0 ? `第 ${settings.fieldsFirstRow} 步` : '本角色第一条动作行' }}</b>
            生效 —— 引擎只读该角色的第一条非事件行；本行填的值<b>不会进计算</b>，所以这里不再给输入框。
            <span v-if="axisFieldValues.length" data-axis-fields-stale>
              本行已存：{{ axisFieldValues.map(item => `${item.label} ${item.value}`).join('、') }}（引擎不读，改到那一行才会生效）。
            </span>
          </p>
        </div>
        <p v-if="settings.preUsable">{{ settings.manualHint?.note || '原版有对应前置规则时才读取前置数值。' }}</p>
        <p v-else data-pre-hidden>本技能没有「前置」读者（引擎不读这一列），所以不显示前置输入。</p>
        <!-- ★ suisui-outro-ui-cleanup（2026-12-12）：无读者的存量「前置」值必须**看得见、清得掉**。
             旧样子：输入框按 preUsable 隐藏 ⇒ 值留在线上了，用户既看不到也删不掉，状态列却一直显示「手改」
             （实证：穗穗延1 `pre:600`）。清除按钮只清 `deadFields`（引擎判定无读者的键），落点
             `parseRowOverrides` 的 `__clear` 分支，那边会按同一份读者判据 fail-closed 复核。 -->
        <p v-if="(settings.deadFields ?? []).length" class="dead-fields" data-dead-fields role="note">
          本行还存着引擎<b>不读</b>的字段：{{ settings.deadFields.map(field => `${field.label} ${field.value}`).join('、') }}
          —— 它不改变任何数值（伤害 / 翾舞次数都不动），只是让状态列显示「手改」。
          <button type="button" data-clear-dead-fields @click="clearDeadFields">清除</button>
        </p>
        <p v-if="row.flag && !settings.preUsable" class="dead-flag-note" data-flag-reader-note role="note">
          「满足前置／条件」勾着：这一列<b>有</b>通用读者（视为获得 1 层同奏 + Buff 的「需要满足」门），
          所以不随上面一起清；只想去掉状态列的「手改」，请自己取消勾选后再「应用到本行并重算」。
        </p>
        <p v-if="settings.fieldsActive" class="axis-fields-on" data-axis-fields-active>
          轴起手值：只有本角色的第一条非事件行（本行）读它；之后按原文的获得/消耗/清空自动流转并按上限夹取。
        </p>
        <div class="cond-block">
          <p class="cond-note" data-cond-note>条件只决定 Buff 是否生效，<b>不会写入资源层数</b>。要改【雪锈】/【黯核】这类层数，请用上面的行字段或「资源流转」。</p>
          <ul v-if="conditionRows.length" class="cond-chips" data-cond-chips>
            <li v-for="(item, index) in conditionRows" :key="`${item.key}-${index}`">
              <span>{{ item.key }} = {{ item.value }}</span>
              <button type="button" :aria-label="`移除条件 ${item.key}`" @click="removeCondition(index)">×</button>
            </li>
          </ul>
          <div v-if="settings.conditionKeys.length" class="cond-add">
            <select :value="newTerm" aria-label="条件术语" @change="newTerm = $event.target.value">
              <option value="">选择术语</option>
              <option v-for="key in settings.conditionKeys" :key="key" :value="key"
                :title="settings.conditionTerms?.[key]?.hint">{{ key }}{{ settings.conditionTerms?.[key]?._deprecated ? '（已废弃）' : '' }}</option>
            </select>
            <input type="number" step="any" aria-label="条件数值" placeholder="数值"
              :value="newValue" @input="newValue = $event.target.value">
            <button type="button" :disabled="!newTerm || newValue === ''" @click="addCondition">添加条件</button>
          </div>
          <p class="cond-terms">可用术语 {{ settings.conditionKeys.join('、') || '（本行没有可用术语）' }}</p>
          <p v-if="settings.conditionKeys.some(key => settings.conditionTerms?.[key]?._deprecated)" class="cond-terms" data-cond-deprecated>
            已废弃术语（填了不产生任何影响）：{{ settings.conditionKeys.filter(key => settings.conditionTerms?.[key]?._deprecated).join('、') }}
          </p>
          <label>高级：条件文本
            <input type="text" placeholder="例如 彤华=60" :value="conditionSource" @input="draft.cond = $event.target.value">
          </label>
        </div>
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
.res-kind { margin-inline-start: .3rem; padding-inline: .25rem; border: 1px solid var(--line); border-radius: .25rem; font-size: .7rem; color: var(--muted); }
.axis-fields-on { margin: 0; font-size: .78rem; color: var(--muted); }
.axis-fields-off { margin: .25rem 0 0; padding: .35rem .5rem; font-size: .78rem; color: var(--text);
  border-inline-start: 3px solid var(--danger, #ff9e95); background: var(--background); border-radius: .25rem; }
/* ★ suisui-outro-ui-cleanup（2026-12-12）：无读者的存量字段提示（可点「清除」）+ 「满足」有读者说明。 */
.dead-fields { margin: .3rem 0 0; padding: .35rem .5rem; display: flex; flex-wrap: wrap; gap: .35rem; align-items: center;
  font-size: .78rem; color: var(--text); border-inline-start: 3px solid var(--accent);
  background: var(--background); border-radius: .25rem; }
.dead-fields button { min-height: 26px; padding-inline: .5rem; }
.dead-flag-note { margin: .25rem 0 0; padding-inline-start: .45rem; font-size: .76rem; color: var(--muted);
  border-inline-start: 3px solid var(--line); }
.cond-block { margin-block: .35rem 0; display: grid; gap: .3rem; }
.cond-note { margin: 0; padding: .3rem .45rem; font-size: .8rem; color: var(--text);
  border-inline-start: 3px solid var(--accent); background: var(--background); }
.cond-chips { display: flex; flex-wrap: wrap; gap: .3rem; margin: 0; padding: 0; list-style: none; }
.cond-chips li { display: flex; align-items: center; gap: .25rem; padding: .1rem .35rem;
  border: 1px solid var(--line); border-radius: .3rem; font-size: .8rem; }
.cond-chips button { min-height: 24px; padding-inline: .3rem; }
.cond-add { display: flex; flex-wrap: wrap; gap: .3rem; align-items: center; }
.cond-add select, .cond-add input { min-height: 30px; background: var(--surface); color: inherit;
  border: 1px solid var(--line); border-radius: .3rem; }
.cond-add input { width: 6rem; }
.cond-terms { margin: 0; font-size: .76rem; color: var(--muted); overflow-wrap: anywhere; }
</style>
