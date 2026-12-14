<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ row: Object, settings: Object, text: String })
const emit = defineEmits(['change'])
const conditionText = computed(() => Object.entries(props.row.cond ?? {}).map(([key, value]) => `${key}=${value}`).join(' '))
// ★ resource-buff-editing：结构化条件编辑（术语 + 数值）。
//   轴行条件的**比较运算**由 Buff 声明侧（`DATA_BUFFS[].cond` 的 op/v）决定，行内只能给「这个术语当前的数值」
//   ⇒ 这里只做「术语 + 数值」，不摆一个会被忽略的运算符下拉（那是新造的假入口）。
//   `draft.cond` 仍是唯一提交口（序列化成引擎 `Engine.Cond.parse` 认的同一份文本）。
const conditionSource = computed(() => props.text ?? conditionText.value)
const conditionRows = computed(() => {
  // 不因增删条件标签而丢掉高级框里还没改好的文本。
  return conditionSource.value.split(/[;；,，、\s]+/).filter(Boolean).map(token => {
    const match = token.match(/^([^=<>:=：]+?)(?:>=|<=|==|>|<|=|：|:)(-?\d+(?:\.\d+)?)$/)
    return { key: match?.[1], value: match?.[2], token }
  })
})
const available = computed(() => props.settings.conditionKeys.filter(key => !deprecated(key)))
const deprecated = key => key && props.settings.conditionTerms?.[key]?._deprecated
const termLabel = key => props.settings.conditionTerms?.[key]?.label || key
const newTerm = ref('')
const newValue = ref('')
function writeConditions(rows) {
  emit('change', rows.map(row => row.token).join(' '))
}
function addCondition() {
  if (!available.value.includes(newTerm.value) || newValue.value === '') return
  const rows = conditionRows.value.filter(row => row.key !== newTerm.value)
  rows.push({ token: `${newTerm.value}=${newValue.value}` })
  writeConditions(rows)
  newValue.value = ''
}
function removeCondition(index) {
  writeConditions(conditionRows.value.filter((_, i) => i !== index))
}
</script>

<template>
  <div class="cond-block">
    <p class="cond-note" data-cond-note>条件只决定 Buff 是否生效，<b>不会写入资源层数</b>。要改【雪锈】/【黯核】这类层数，请用上面的行字段或「资源流转」。</p>
    <ul v-if="conditionRows.some(item => item.key)" class="cond-chips" data-cond-chips>
      <template v-for="(item, index) in conditionRows" :key="`${item.key}-${index}`">
        <li v-if="item.key">
          <span>{{ termLabel(item.key) }} = {{ item.value }}{{ deprecated(item.key) ? '（已废弃）' : '' }}</span>
          <button type="button" :aria-label="`移除条件 ${termLabel(item.key)}`" @click="removeCondition(index)">×</button>
        </li>
      </template>
    </ul>
    <div v-if="available.length" class="cond-add">
      <select :value="newTerm" aria-label="条件术语" @change="newTerm = $event.target.value">
        <option value="">选择术语</option>
        <option v-for="key in available" :key="key" :value="key"
          :title="settings.conditionTerms?.[key]?.hint">{{ termLabel(key) }}</option>
      </select>
      <input type="number" step="any" aria-label="条件数值" placeholder="数值"
        :value="newValue" @input="newValue = $event.target.value">
      <button type="button" :disabled="!available.includes(newTerm) || newValue === ''" @click="addCondition">添加条件</button>
    </div>
    <p class="cond-terms">可用术语 {{ available.map(termLabel).join('、') || '（本行没有可用术语）' }}</p>
    <p v-if="conditionRows.some(item => deprecated(item.key))" class="cond-terms" data-cond-deprecated>
      已废弃条件不能新加或改值；点 × 移除旧值后，应用到本行。
    </p>
    <label>高级：条件文本
      <input type="text" placeholder="例如 缚罪标记=1" :value="conditionSource" @input="emit('change', $event.target.value)">
    </label>
  </div>
</template>

<style scoped>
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
.cond-block label { display: grid; gap: .15rem; font-size: .85rem; }
.cond-block label input { min-width: 0; background: var(--surface); color: inherit; border: 1px solid var(--line); border-radius: .35rem; }
.cond-terms { margin: 0; font-size: .76rem; color: var(--muted); overflow-wrap: anywhere; }
</style>
