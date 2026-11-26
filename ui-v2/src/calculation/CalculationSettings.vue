<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({ snapshot: Object, catalog: Object })
const emit = defineEmits(['apply'])
const formVersion = ref(0)
watch(() => props.snapshot.input, () => { formVersion.value++ })

const targetFields = [
  { key: 'level', label: '怪物等级', min: 1, max: 200, step: 1 },
  { key: 'defenseUp', label: '防御提升（%）', min: -100, max: 500, step: 'any' },
  { key: 'dmgReduction', label: '免伤（%）', min: 0, max: 100, step: 'any' },
]
const target = computed(() => ({ ...props.catalog.targetDefaults, ...props.snapshot.input.target }))
const resistance = computed(() => ({ ...props.catalog.targetDefaults.resist, ...target.value.resist }))
const settings = computed(() => props.snapshot.result.calculationSettings)

function apply(event) {
  const data = new FormData(event.currentTarget)
  const number = key => Number(data.get(key))
  const target = Object.fromEntries(targetFields.map(({ key }) => [key, number(key)]))
  target.resist = Object.fromEntries(Object.keys(resistance.value).map(key => [key, number(`resist:${key}`)]))
  const axisInputs = Object.fromEntries(props.catalog.axisInputs.map(({ key }) => [key, number(`axis:${key}`)]))
  const conditions = Object.fromEntries(settings.value.conditionKeys.flatMap(key => {
    const value = data.get(`condition:${key}`)
    return value === '' ? [] : [[key, Number(value)]]
  }))
  emit('apply', { target, critMode: data.get('critMode'), axisInputs, conditions })
}
</script>

<template>
  <details class="calculation-settings">
    <summary>目标与计算口径 · {{ (snapshot.input.critMode ?? catalog.critModeDefault) === 'crit' ? '全暴击' : '期望值' }}</summary>
    <form :key="formVersion" @submit.prevent="apply">
      <fieldset>
        <legend>目标与暴击</legend>
        <label>暴击口径
          <select name="critMode" :value="snapshot.input.critMode ?? catalog.critModeDefault">
            <option value="expect">期望值</option><option value="crit">全暴击</option>
          </select>
        </label>
        <label v-for="field in targetFields" :key="field.key">{{ field.label }}
          <input :name="field.key" type="number" v-bind="{ min: field.min, max: field.max, step: field.step }" :value="target[field.key]" required>
        </label>
        <label v-for="(value, element) in resistance" :key="element">{{ element }}抗性（%）
          <input :name="`resist:${element}`" type="number" min="-100" max="200" step="any" :value="value" required>
        </label>
      </fieldset>
      <fieldset>
        <legend>轴级输入</legend>
        <label v-for="field in catalog.axisInputs" :key="field.key" :title="field.note">{{ field.label }}{{ field.unit ? `（${field.unit}）` : '' }}
          <select v-if="field.type === 'select'" :name="`axis:${field.key}`" :value="settings.axisInputs[field.key]">
            <option v-for="option in field.opts" :key="option.v" :value="option.v">{{ option.label }}</option>
          </select>
          <input v-else :name="`axis:${field.key}`" type="number" :min="field.min" :max="field.max"
            :step="field.type === 'int' ? 1 : 'any'" :value="settings.axisInputs[field.key]" required>
        </label>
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
        <button type="button" @click="formVersion++; emit('apply')">恢复默认</button>
      </div>
    </form>
  </details>
</template>

<style scoped>
.calculation-settings { min-width: 0; margin-block: .6rem; }
summary { cursor: pointer; font-weight: 650; }
fieldset { min-width: 0; margin: .6rem 0; border: 1px solid var(--line); }
label { display: grid; gap: .15rem; margin-block: .35rem; font-size: .85rem; }
input, select { width: 100%; min-width: 0; color: inherit; background: var(--surface); border: 1px solid var(--line); border-radius: .35rem; }
p { margin: .1rem 0; font-size: .8rem; color: var(--muted); }
.calculation-actions { display: flex; gap: .35rem; flex-wrap: wrap; }
</style>
