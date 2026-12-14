<script setup>
import { computed, ref, watch } from 'vue'

// 行检查器「快捷轴级输入」区（resource-buff-editing 2026-12-10）。
//
// 为什么需要它（诊断报告 §2 ③）：`ssXwFfx`/`ssXwIv` 确实在「目标与计算口径 → 轴级输入」折叠面板里，
// 但那是 26 个字段里的第 25/26 位 ⇒ 用户以为「芳菲信输入没了」，把「大招没伤害」当成机制回归。
// 本区把 `DATA_AXIS_ROW_INPUTS["<角色>|<技能>"]` 声明的几个轴级输入搬到本行旁边；
// **写回仍是轴级 `axisInputs`（整条轴共用）**，不改成行级资源。
const props = defineProps({ inputs: { type: Array, default: () => [] }, hint: Object, apply: Function })
// 只保存编辑过的键；重算时更新未编辑字段，不覆盖未提交的原始输入。
const edits = ref({})
const error = ref('')
const status = ref('')
const fieldValue = field => edits.value[field.key] ?? String(field.value ?? field.def ?? '')
const dirty = computed(() => props.inputs.some(field => Object.hasOwn(edits.value, field.key)))
watch(() => props.inputs.map(field => field.key).join('|'), () => {
  edits.value = {}
  error.value = status.value = ''
})
function edit(field, value) {
  if (value === String(field.value ?? field.def ?? '')) delete edits.value[field.key]
  else edits.value[field.key] = value
  error.value = status.value = ''
}
function validate(field, raw) {
  const value = Number(raw)
  if (field.type === 'select') {
    if (!field.opts?.some(option => String(option.v) === raw)) return '请选择有效选项'
  } else {
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim()) || !Number.isFinite(value)) return '请输入有效数值'
    if (field.type === 'int' && !Number.isSafeInteger(value)) return '请输入整数'
  }
  if (field.min != null && value < field.min) return `不得小于 ${field.min}`
  if (field.max != null && value > field.max) return `不得超过 ${field.max}`
  return ''
}
function save() {
  error.value = status.value = ''
  const patch = {}
  for (const field of props.inputs) {
    if (!Object.hasOwn(edits.value, field.key)) continue
    const raw = edits.value[field.key]
    const failure = validate(field, raw)
    if (failure) { error.value = `「${field.label}」${failure}`; return }
    patch[field.key] = Number(raw)
  }
  if (!Object.keys(patch).length) return
  const message = props.apply?.(patch) ?? ''
  if (message) { error.value = message; return }
  edits.value = {}
  status.value = '已写入轴级输入并重算'
}
</script>

<template>
  <section v-if="inputs.length" class="row-axis-inputs" aria-label="轴级输入（整条轴共用）" data-row-axis-inputs>
    <h3>轴级输入 · 整条轴共用</h3>
    <p v-if="hint?.note" class="rai-hint" data-axis-hint>{{ hint.note }}</p>
    <div class="rai-grid">
      <label v-for="field in inputs" :key="field.key">
        <span class="rai-label">{{ field.label }}<span v-if="field.unit" class="rai-unit">（{{ field.unit }}）</span></span>
        <select v-if="field.type === 'select'" :value="fieldValue(field)" :aria-label="field.label"
          @change="edit(field, $event.target.value)">
          <option v-for="option in field.opts ?? []" :key="option.v" :value="option.v">{{ option.label }}</option>
        </select>
        <input v-else type="text" :inputmode="field.type === 'int' ? 'numeric' : 'decimal'"
          :aria-label="field.label" :value="fieldValue(field)" @input="edit(field, $event.target.value)">
      </label>
    </div>
    <p v-if="inputs.some(field => field.note)" class="rai-note">
      <template v-for="field in inputs" :key="field.key"><span v-if="field.note">{{ field.label }}：{{ field.note }}</span></template>
    </p>
    <div class="rai-actions">
      <button type="button" :disabled="!dirty" data-save-axis-inputs @click="save">写入轴级输入并重算</button>
    </div>
    <p v-if="error" role="alert" class="rai-error">{{ error }}</p>
    <p v-else-if="status" role="status">{{ status }}</p>
  </section>
</template>

<style scoped>
.row-axis-inputs { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-radius: .4rem; }
.row-axis-inputs h3 { margin-block: 0 .3rem; font-size: .95rem; }
.rai-hint { margin: 0 0 .4rem; font-size: .8rem; color: var(--text); border-inline-start: 3px solid var(--accent); padding-inline-start: .45rem; }
.rai-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem .6rem; }
.rai-grid label { display: grid; gap: .15rem; font-size: .82rem; }
.rai-label { color: var(--muted); }
.rai-unit { font-size: .75rem; }
.rai-grid input, .rai-grid select { width: 100%; min-width: 0; background: var(--surface); color: inherit; border: 1px solid var(--line); border-radius: .35rem; }
.rai-note { margin: .35rem 0 0; display: grid; gap: .1rem; font-size: .76rem; color: var(--muted); overflow-wrap: anywhere; }
.rai-actions { margin-block: .5rem 0; }
.rai-error { margin: .3rem 0 0; font-size: .8rem; color: var(--danger, #ff9e95); }
@media (max-width: 720px) {
  .rai-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>