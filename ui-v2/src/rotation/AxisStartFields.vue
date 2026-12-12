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
</script>

<template>
  <div v-for="field in fields" :key="field.row" class="axis-start" :title="field.note">
    <label>{{ field.label }} <small>{{ field.mode }}</small>
      <input type="number" :data-axis-start="field.row" :aria-label="`${field.label} 轴起手值`"
        :min="field.min" :max="field.max" :step="field.type === 'int' ? 1 : 'any'" :value="field.value"
        placeholder="自动" @input="emit('change', field.row, $event.target.value)">
    </label>
    <button type="button" :aria-label="`${field.label} 恢复自动`" :disabled="!field.explicit"
      @click="emit('change', field.row, '')">恢复自动</button>
  </div>
</template>

<style scoped>
.axis-start { min-width: 0; font-size: .85rem; }
small { color: var(--muted); }
input { display: block; width: 100%; margin-block: .2rem; background: var(--surface); color: inherit; border: 1px solid var(--line); border-radius: .35rem; }
button { font-size: .78rem; }
</style>
