<script setup>
import { computed, ref, watch } from 'vue'
import SingleTargetSettings from './SingleTargetSettings.vue'
import { targetAxisKeys, targetDraft, targetPatch } from './targetSettings.js'

const props = defineProps({ snapshot: Object, catalog: Object, expanded: Boolean })
const emit = defineEmits(['apply'])
const formVersion = ref(0)
const readTarget = () => targetDraft(props.snapshot.input.target, props.snapshot.result.calculationSettings.axisInputs, props.catalog)
const draft = ref(readTarget())
function resetDraft() {
  draft.value = readTarget()
  formVersion.value++
}
watch(() => props.snapshot.input, resetDraft)

const axisFields = computed(() => props.catalog.axisInputs.filter(field => !targetAxisKeys.includes(field.key)))
const settings = computed(() => props.snapshot.result.calculationSettings)

function apply(event) {
  const data = new FormData(event.currentTarget)
  const number = key => Number(data.get(key))
  const { target, axisInputs, replaceTarget } = targetPatch(draft.value)
  for (const { key } of axisFields.value) axisInputs[key] = number(`axis:${key}`)
  const conditions = Object.fromEntries(settings.value.conditionKeys.flatMap(key => {
    const value = data.get(`condition:${key}`)
    return value === '' ? [] : [[key, Number(value)]]
  }))
  emit('apply', { target, replaceTarget, critMode: data.get('critMode'), axisInputs, conditions })
}
</script>

<template>
  <details class="calculation-settings" :open="expanded">
    <summary>目标与计算口径 · {{ (snapshot.input.critMode ?? catalog.critModeDefault) === 'crit' ? '全暴击' : '期望值' }}</summary>
    <form :key="formVersion" @submit.prevent="apply">
      <SingleTargetSettings v-model:draft="draft" :catalog="catalog" />
      <fieldset>
        <legend>暴击</legend>
        <label>暴击口径
          <select name="critMode" :value="snapshot.input.critMode ?? catalog.critModeDefault">
            <option value="expect">期望值</option><option value="crit">全暴击</option>
          </select>
        </label>
      </fieldset>
      <fieldset>
        <legend>轴级输入</legend>
        <p>这些参数作用于整条轴，只影响读取它们的技能或装备。不确定时保留默认；修改后点「应用并重算」。</p>
        <div v-for="field in axisFields" :key="field.key" class="axis-setting">
          <label>{{ field.label }}{{ field.unit ? `（${field.unit}）` : '' }}
            <select v-if="field.type === 'select'" :name="`axis:${field.key}`" :value="settings.axisInputs[field.key]">
              <option v-for="option in field.opts" :key="option.v" :value="option.v">{{ option.label }}</option>
            </select>
            <input v-else :name="`axis:${field.key}`" type="number" :min="field.min" :max="field.max"
              :step="field.type === 'int' ? 1 : 'any'" :value="settings.axisInputs[field.key]" required>
          </label>
          <details class="axis-help">
            <summary>用法与默认值</summary>
            <p>默认：{{ field.opts?.find(option => option.v === field.def)?.label ?? `${field.def}${field.unit ?? ''}` }}</p>
            <p v-if="field.note">{{ field.note }}</p>
          </details>
        </div>
      </fieldset>
      <fieldset v-if="settings.conditionKeys.length">
        <legend>全轴条件</legend>
        <p>留空沿用原版缺省判定。已有行内条件优先。</p>
        <label v-for="key in settings.conditionKeys" :key="key" :title="catalog.conditionTerms[key]?.hint">
          {{ key }}{{ catalog.conditionTerms[key]?.unit ? `（${catalog.conditionTerms[key].unit}）` : '' }}
          <input :name="`condition:${key}`" type="number" step="any" placeholder="未填" :value="snapshot.input.conditions?.[key] ?? ''">
        </label>
      </fieldset>
      <div class="calculation-actions">
        <button type="submit">应用并重算</button>
        <button type="button" @click="resetDraft(); emit('apply', { replaceTarget: true })">恢复默认</button>
      </div>
    </form>
  </details>
</template>

<style scoped>
.calculation-settings { min-width: 0; margin-block: .6rem; }
summary { cursor: pointer; font-weight: 650; }
fieldset { min-width: 0; margin: .6rem 0; border: 1px solid var(--line); }
.calculation-settings :deep(label) { display: grid; gap: .15rem; margin-block: .35rem; font-size: .85rem; }
.calculation-settings :deep(input), .calculation-settings :deep(select) { width: 100%; min-width: 0; color: inherit; background: var(--surface); border: 1px solid var(--line); border-radius: .35rem; }
.calculation-settings :deep(p) { margin: .1rem 0; font-size: .8rem; color: var(--muted); }
.axis-setting + .axis-setting { margin-top: .5rem; }
.axis-help summary { color: var(--muted); padding-block: .3rem; font-size: .8rem; }
.calculation-actions { display: flex; gap: .35rem; flex-wrap: wrap; }
</style>
