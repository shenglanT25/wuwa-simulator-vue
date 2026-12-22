<script setup>
import { computed } from 'vue'
import AxisStartFields from './AxisStartFields.vue'
import CollapsibleHelp from './CollapsibleHelp.vue'
import { EVENT_TYPES } from './axisEvent.js'
import { PRECONDITION_GROUPS, conditionEntries, conditionTextOf, removeConditionValue, setConditionValue } from './preconditionCatalog.js'

const props = defineProps({
  row: { type: Object, required: true },
  settings: { type: Object, required: true },
  draft: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['patch', 'insertEvent', 'clearDead'])
const entries = computed(() => conditionEntries(props.settings, props.row, props.draft))
const activeEntries = computed(() => entries.value.filter(entry => !entry.deprecated))
const legacyEntries = computed(() => entries.value.filter(entry => entry.deprecated))
const conditionBuffs = computed(() => Object.values(props.settings.buffs ?? {}).flat().filter(buff => buff.needFlag || buff.condText))
const eventTypes = Object.entries(EVENT_TYPES)
const flagValue = computed(() => props.draft.flag ?? !!props.row.flag)
const preValue = computed(() => props.draft.pre ?? props.row.pre ?? 0)
const skipValue = key => props.draft[key] ?? !!props.row[key]

function patch(values) { emit('patch', values) }
function patchField(key, value) { patch({ [key]: value }) }
function patchFields(key, value) { patch({ fields: { ...(props.draft.fields ?? {}), [key]: value } }) }
function setCondition(key, value) {
  patchField('cond', setConditionValue(conditionTextOf(props.row, props.draft), key, value))
}
function removeCondition(key) {
  patchField('cond', removeConditionValue(conditionTextOf(props.row, props.draft), key))
}
function entriesFor(group) { return activeEntries.value.filter(entry => entry.group === group) }
</script>

<template>
  <section class="precondition-panel" aria-label="释放前设置" data-precondition-panel>
    <header>
      <h3>释放前设置</h3>
      <CollapsibleHelp label="功能说明">
        <p>按“角色状态、目标状态、主动触发、释放前动作”分类设置；所有数值仍写入原版条件规则。</p>
        <p class="condition-note" data-cond-note>条件只决定 Buff 是否生效，<b>不会写入资源层数</b>；资源多少请在「倍率与资源」中查看和调整。</p>
      </CollapsibleHelp>
    </header>
    <section v-for="group in PRECONDITION_GROUPS" :key="group.id" class="precondition-group" :data-precondition-group="group.id">
      <h4>{{ group.label }}</h4>
      <template v-if="group.id === 'self'">
        <label v-if="settings.preUsable" class="precondition-field">
          <span>{{ settings.manualHint?.what || '资源前置' }}<small>{{ settings.manualHint?.note || '释放前手动设置的资源点数。' }}</small></span>
          <input type="number" min="0" step="1" :aria-label="`${settings.manualHint?.what || '资源前置'} 释放前值`" :value="preValue" @input="patchField('pre', $event.target.value)">
        </label>
        <p v-else class="precondition-note" data-pre-hidden>本技能没有读取“资源前置”，不显示无效输入。</p>
        <AxisStartFields v-if="settings.fields?.length" :row="row" :settings="settings" :edits="draft.fields" @change="patchFields" />
      </template>
      <label v-for="entry in entriesFor(group.id)" :key="entry.key" class="precondition-field">
        <span>{{ entry.label }}<small>{{ entry.hint }}</small></span>
        <span class="condition-input"><input type="number" step="any" :value="entry.value" :aria-label="entry.label" @input="setCondition(entry.key, $event.target.value)"><em>{{ entry.unit }}</em></span>
      </label>
      <p v-if="group.id !== 'self' && !entriesFor(group.id).length" class="precondition-note">当前技能没有这类条件。</p>
      <template v-if="group.id === 'action'">
        <label class="precondition-check"><input type="checkbox" :checked="flagValue" @change="patchField('flag', $event.target.checked)"><span>满足前置／条件<small>把本行引擎无法自动判定的条件门视为满足；只影响当前行。</small></span></label>
        <div v-if="conditionBuffs.length" class="condition-buffs">
          <b>本行可触发的条件 Buff</b>
          <ul><li v-for="buff in conditionBuffs" :key="buff.id"><span>{{ buff.name }}</span><small v-if="buff.condText">{{ buff.condText }}</small></li></ul>
          <p>逐条开关在下方「逐条 Buff」中设置。</p>
        </div>
      </template>
    </section>
    <section class="precondition-events" data-precondition-events>
      <h4>释放前动作</h4>
      <p>在当前位置前插入一条现有事件行，不产生伤害；默认提前 0.5 秒，0 秒行则插在同刻之前。</p>
      <div><button v-for="[type, label] in eventTypes" :key="type" type="button" @click="emit('insertEvent', type)">在本行前插入「{{ label }}」</button></div>
    </section>
    <section class="precondition-switches">
      <h4>本行效果开关</h4>
      <label class="precondition-check"><input type="checkbox" :checked="skipValue('skipBuffs')" @change="patchField('skipBuffs', $event.target.checked)"><span>关闭本行触发的 Buff</span></label>
      <label class="precondition-check"><input type="checkbox" :checked="skipValue('skipEffects')" @change="patchField('skipEffects', $event.target.checked)"><span>关闭本行附加效应</span></label>
      <label class="precondition-check"><input type="checkbox" :checked="skipValue('skipUtility')" @change="patchField('skipUtility', $event.target.checked)"><span>关闭本行治疗／护盾等辅助效果</span></label>
    </section>
    <section v-if="legacyEntries.length || settings.deadFields?.length || (row.flag && !settings.preUsable)" class="precondition-legacy" data-cond-deprecated>
      <h4>旧方案兼容值</h4>
      <p>这些值来自旧方案或已废弃规则；默认不提供新增入口，删除不会改变其他字段。</p>
      <ul>
        <li v-for="entry in legacyEntries" :key="entry.key"><span>{{ entry.label }} = {{ entry.value }} {{ entry.unit }}（已废弃）</span><button type="button" @click="removeCondition(entry.key)">移除</button></li>
        <li v-for="field in settings.deadFields ?? []" :key="field.key" data-dead-fields><span>{{ field.label }} = {{ field.value }}（本技能不读取，不改变任何数值）</span><button type="button" data-clear-dead-fields @click="emit('clearDead')">清除</button></li>
        <li v-if="row.flag && !settings.preUsable" data-flag-reader-note><span>「满足前置／条件」仍有通用读者，保留可影响同奏与条件门。</span></li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.precondition-panel { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border: 1px solid var(--line); border-radius: .45rem; }
.precondition-panel header h3 { margin: 0 0 .25rem; font-size: .95rem; }
.precondition-panel header p, .precondition-note { margin: .2rem 0 .5rem; color: var(--muted); font-size: .78rem; }
.precondition-panel header :deep(.feature-help-body .condition-note) { margin-bottom: .1rem; }
.precondition-group, .precondition-events, .precondition-switches, .precondition-legacy { margin-top: .55rem; padding-top: .45rem; border-top: 1px solid var(--line); }
.precondition-panel h4 { margin: 0 0 .35rem; font-size: .84rem; color: var(--accent); }
.precondition-field { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .35rem .7rem; align-items: center; margin-block: .35rem; font-size: .82rem; }
.precondition-field > span:first-child { min-width: 0; }
.precondition-field small { display: block; color: var(--muted); font-size: .74rem; font-weight: 400; }
.condition-input { display: inline-flex; align-items: center; gap: .3rem; }
.condition-input input { width: 6rem; padding: .3rem .4rem; color: var(--text); background: var(--background); border: 1px solid var(--line); border-radius: .3rem; }
.condition-input em { color: var(--muted); font-size: .74rem; font-style: normal; }
.precondition-check { display: flex; gap: .4rem; align-items: flex-start; margin-block: .35rem; font-size: .82rem; }
.precondition-check small { display: block; color: var(--muted); font-size: .74rem; }
.condition-buffs { margin-top: .4rem; padding: .4rem .5rem; background: var(--background); border-radius: .3rem; font-size: .78rem; }
.condition-buffs ul { list-style: none; padding: 0; margin: .25rem 0; display: grid; gap: .2rem; }
.condition-buffs li { display: flex; flex-wrap: wrap; gap: .2rem .5rem; }
.condition-buffs small, .condition-buffs p { color: var(--muted); }
.precondition-events > div { display: flex; flex-wrap: wrap; gap: .3rem; }
.precondition-events button { min-height: 32px; padding: .3rem .5rem; font-size: .76rem; }
.precondition-legacy ul { list-style: none; padding: 0; margin: .25rem 0; display: grid; gap: .25rem; font-size: .78rem; }
.precondition-legacy li { display: flex; flex-wrap: wrap; gap: .35rem; align-items: center; justify-content: space-between; }
@media (max-width: 720px) {
  .precondition-field { grid-template-columns: minmax(0, 1fr); }
  .condition-input { justify-content: flex-start; }
}
</style>
