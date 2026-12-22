<script setup>
import { computed, ref, watch } from 'vue'
import SingleTargetSettings from './SingleTargetSettings.vue'
import MonsterQueueSettings from './MonsterQueueSettings.vue'
import ResourceModelRuntimeStatus from './ResourceModelRuntimeStatus.vue'
import { targetAxisKeys, targetDraft, targetPatch } from './targetSettings.js'
import { filterAxisFields } from './axisInputFields.js'
import { gateDraft, queueDraft, queuePatch, selectEntry } from './monsterQueue.js'

const props = defineProps({ snapshot: Object, catalog: Object, expanded: Boolean })
const emit = defineEmits(['apply', 'switch'])
const formVersion = ref(0)
const formError = ref('')
const readTarget = () => targetDraft(props.snapshot.input.target, props.snapshot.result.calculationSettings.axisInputs, props.catalog)
const draft = ref(readTarget())
const mode = ref(props.snapshot.input.monsters?.length ? 'queue' : 'single')
const queueDrafts = ref(queueDraft(props.snapshot.input))
const gate = ref(gateDraft(props.snapshot.input, props.snapshot.result.calculationSettings.axisInputs))
function resetDraft() {
  draft.value = readTarget()
  mode.value = props.snapshot.input.monsters?.length ? 'queue' : 'single'
  queueDrafts.value = queueDraft(props.snapshot.input)
  gate.value = gateDraft(props.snapshot.input, props.snapshot.result.calculationSettings.axisInputs)
  formError.value = ''
  formVersion.value++
}
watch(() => props.snapshot.input, resetDraft)
watch(mode, value => {
  if (value === 'queue' && !queueDrafts.value.length) queueDrafts.value = [selectEntry('', props.catalog)]
})

const allAxisFields = computed(() => props.catalog.axisInputs.filter(field => !targetAxisKeys.includes(field.key)))
const axisFields = computed(() => filterAxisFields(allAxisFields.value, props.snapshot.input, props.snapshot.members ?? [], props.catalog.characters ?? []))
const settings = computed(() => props.snapshot.result.calculationSettings)
// 统一资源模型运行时（实验）：★ B5c 起构建期默认开启。
//   ① 输入里明确写了开关（1 / 0）⇒ 回填那一个，用户看到的就是自己选过的；
//   ② 输入里没有这个键（旧方案 / 旧轴卡）⇒ 回填**构建期默认值**那一项（取引擎读数 flag.compiled，
//      不在 UI 里硬编码 0/1）—— 默认开就不能还显示「关闭」，否则表单会跟实际计算不一致；
//   ③ 提交：开启 ⇒ 1；关闭 ⇒ null（teamStore 把 null 落成显式 0，见 applyCalculationSettings 的注释）。
const compiledDefault = computed(() => (Number(props.snapshot.result?.resourceModelRuntime?.flag?.compiled) === 1 ? 1 : 0))
const runtimeChoice = computed(() => {
  const raw = props.snapshot.input?.resourceModelRuntime
  if (raw === 1 || raw === true) return '1'
  if (raw === 0 || raw === false) return '0'
  return String(compiledDefault.value)
})
// 字段增量在持有 ref 的这一层合并（同步、永远新值），子组件不基于旧 props 拼整份草稿。
function patchEntry(index, values) {
  queueDrafts.value = queueDrafts.value.map((entry, i) => i === index ? { ...entry, ...values } : entry)
}
function replaceEntry(index, draft) {
  queueDrafts.value = queueDrafts.value.map((entry, i) => i === index ? draft : entry)
}
function addEntry() {
  queueDrafts.value = [...queueDrafts.value, selectEntry('', props.catalog)]
}
function removeEntry(index) {
  queueDrafts.value = queueDrafts.value.filter((_, i) => i !== index)
}
function frontEntry(index) {
  const next = [...queueDrafts.value]
  next.unshift(next.splice(index, 1)[0])
  queueDrafts.value = next
}
function patchGate(values) {
  gate.value = { ...gate.value, ...values }
}

function apply(event) {
  formError.value = ''
  const data = new FormData(event.currentTarget)
  const number = key => Number(data.get(key))
  let patch
  try {
    patch = mode.value === 'queue'
      ? queuePatch(queueDrafts.value, gate.value)
      : { ...targetPatch(draft.value), monsters: null }
  } catch (cause) {
    formError.value = cause.message
    return
  }
  const { target, axisInputs, replaceTarget, monsters, monMode } = patch
  const nextAxisInputs = { ...settings.value.axisInputs }
  for (const { key } of axisFields.value) nextAxisInputs[key] = number(`axis:${key}`)
  Object.assign(nextAxisInputs, axisInputs)
  const conditions = Object.fromEntries(settings.value.conditionKeys.flatMap(key => {
    const value = data.get(`condition:${key}`)
    return value === '' ? [] : [[key, Number(value)]]
  }))
  // 运行时开关：开启时随 input 带 1；关闭时带 null，由 teamStore 落成显式 0（删键在默认开启后会回到开启）。
  const resourceModelRuntime = data.get('resourceModelRuntime') === '1' ? 1 : null
  emit('apply', {
    target, replaceTarget, monsters, monMode, critMode: data.get('critMode'), axisInputs: nextAxisInputs, conditions, resourceModelRuntime,
  })
}
</script>

<template>
  <details class="calculation-settings" :open="expanded">
    <summary>目标与计算口径 · {{ (snapshot.input.critMode ?? catalog.critModeDefault) === 'crit' ? '全暴击' : '期望值' }}</summary>
    <form :key="formVersion" @submit.prevent="apply">
      <label class="target-mode">目标模式
        <select v-model="mode" aria-label="目标模式">
          <option value="single">单目标</option>
          <option value="queue">多怪队列</option>
        </select>
      </label>
      <SingleTargetSettings v-if="mode === 'single'" v-model:draft="draft" :catalog="catalog" />
      <MonsterQueueSettings v-else :drafts="queueDrafts" :gate="gate" :catalog="catalog"
        :view="snapshot.result.monQueue ?? null"
        @replace="replaceEntry" @patch="patchEntry" @add="addEntry" @remove="removeEntry" @front="frontEntry"
        @patch-gate="patchGate" @switch="emit('switch', $event)" />
      <fieldset>
        <legend>暴击</legend>
        <label>暴击口径
          <select name="critMode" :value="snapshot.input.critMode ?? catalog.critModeDefault">
            <option value="expect">期望值</option><option value="crit">全暴击</option>
          </select>
        </label>
      </fieldset>
      <fieldset>
        <legend>统一资源模型运行时（实验）</legend>
        <p>默认跟随构建期设置（当前：{{ compiledDefault === 1 ? '开启' : '关闭' }}）；开启后本次计算由统一资源模型接管资源读写，关闭 = 走原路径。开关随方案保存，可随时关回。</p>
        <label>运行期开关
          <select name="resourceModelRuntime" :value="runtimeChoice" aria-label="统一资源模型运行时">
            <option value="0">关闭</option>
            <option value="1">开启（实验）</option>
          </select>
        </label>
        <ResourceModelRuntimeStatus :snapshot="snapshot" :title="false" />
      </fieldset>
      <fieldset>
        <legend>轴级输入</legend>
        <p>仅显示当前轴角色相关输入与通用参数；参数作用于整条轴，不确定时保留默认，修改后点「应用并重算」。</p>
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
      <p v-if="formError" role="alert" class="app-error">{{ formError }}</p>
      <div class="calculation-actions">
        <button type="submit">应用并重算</button>
        <button type="button" @click="resetDraft(); emit('apply', { replaceTarget: true, monsters: null })">恢复默认</button>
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