<script setup>
import { computed } from 'vue'

const props = defineProps({ settings: Object, row: Object, edits: Object })
const emit = defineEmits(['change'])
const present = value => value != null && value !== ''
const fields = computed(() => props.settings.fields.map(field => {
  const key = field.row
  const raw = props.edits?.[key] ?? props.row[key]
  const explicit = present(raw)
  const resetting = !explicit && present(props.row[key])
  // 未应用的清空不回填旧显式数值，也不把引擎的显示值写入草稿。
  const initial = props.settings.fieldsInitial?.[key]
  const value = explicit ? raw : props.edits?.[key] ?? initial ?? ''
  const mode = explicit ? '显式' : resetting ? '待恢复自动' : `自动 · ${initial ?? '未记录'}`
  return { ...field, value, mode, explicit }
}))
const axisFieldValues = computed(() => (props.settings.fields ?? [])
  .map(field => ({ label: field.label, value: props.row?.[field.row], effective: props.settings.fieldsEffective?.[field.row] }))
  .filter(item => item.value !== undefined && item.value !== null && item.value !== '')
  // 与首行同值的旧值只是冗余，不点名（旧卡常有整列同值）；只有「本行与生效值不同」才算静默无效的风险。
  .filter(item => String(item.value) !== String(item.effective ?? '')))
</script>

<template>
  <template v-if="settings.fieldsActive">
    <div v-for="field in fields" :key="field.row" class="axis-start" :title="field.note">
      <label>{{ field.label }} <small>{{ field.mode }}</small>
        <input type="number" :data-axis-start="field.row" :aria-label="`${field.label} 轴起手值`"
          :min="field.min" :max="field.max" :step="field.type === 'int' ? 1 : 'any'" :value="field.value"
          placeholder="自动" @input="emit('change', field.row, $event.target.value)">
      </label>
      <button type="button" :aria-label="`${field.label} 恢复自动`" :disabled="!field.explicit"
        @click="emit('change', field.row, '')">恢复自动</button>
    </div>
    <p class="axis-fields-on" data-axis-fields-active>
      轴起手值只在本角色最早执行的动作行生效。清空或点「恢复自动」后应用到本行，按引擎初值重算。手填 0 会保留显式零值。
    </p>
  </template>
  <p v-else class="axis-fields-off" data-axis-fields-inactive role="note">
    轴起手值（{{ settings.fields.map(field => field.label).join('、') }}）只在
    <b>{{ settings.fieldsFirstRow > 0 ? `第 ${settings.fieldsFirstRow} 步` : '本角色第一条动作行' }}</b>
    生效 —— 引擎只读该角色最早执行的动作行，跳过事件与进战标记；本行填的值<b>不会进计算</b>，所以这里不再给输入框。
    <span v-if="axisFieldValues.length" data-axis-fields-stale>
      本行已存：{{ axisFieldValues.map(item => `${item.label} ${item.value}`).join('、') }}（引擎不读，改到那一行才会生效）。
    </span>
  </p>
</template>

<style scoped>
.axis-start { min-width: 0; font-size: .85rem; }
small { color: var(--muted); }
input { display: block; width: 100%; margin-block: .2rem; background: var(--surface); color: inherit; border: 1px solid var(--line); border-radius: .35rem; }
button { font-size: .78rem; }
.axis-fields-on { grid-column: 1 / -1; margin: 0; font-size: .78rem; color: var(--muted); }
.axis-fields-off { grid-column: 1 / -1; margin: .25rem 0 0; padding: .35rem .5rem; font-size: .78rem; color: var(--text);
  border-inline-start: 3px solid var(--danger, #ff9e95); background: var(--background); border-radius: .25rem; }
</style>
