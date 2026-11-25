<script setup>
import { computed, shallowRef } from 'vue'
import { getCatalog, getPresetInput, simulateAxis } from './engine/bridge.js'
import { selectDamageRows, selectPresetOptions } from './engine/selectors.js'

const options = selectPresetOptions(getCatalog())
const result = shallowRef(null)
const error = shallowRef('')
const rows = computed(() => result.value ? selectDamageRows(result.value) : [])
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })

// 用预设验证桥接，切换时以新的结果快照替换当前读数。
function showPreset(id) {
  error.value = ''
  result.value = null
  try {
    result.value = simulateAxis(getPresetInput(id))
  } catch (cause) {
    error.value = cause.message
  }
}
const selected = shallowRef(options[0]?.value ?? '')
if (selected.value) showPreset(selected.value)

function changePreset(event) {
  selected.value = event.target.value
  showPreset(selected.value)
}
</script>

<template>
  <main>
    <h1>鸣潮伤害模拟器</h1>
    <label>
      配队方案
      <select :value="selected" @change="changePreset">
        <option v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </label>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="result">
      <dl aria-live="polite">
        <div><dt>总伤害</dt><dd data-total>{{ Math.round(result.total).toLocaleString('zh-CN') }}</dd></div>
        <div><dt>直伤</dt><dd>{{ format.format(result.direct) }}</dd></div>
        <div><dt>效应伤害</dt><dd>{{ format.format(result.effect) }}</dd></div>
      </dl>
      <table>
        <caption>输出轴</caption>
        <thead><tr><th>时刻（秒）</th><th>角色</th><th>技能</th><th>命中</th><th>直伤</th></tr></thead>
        <tbody>
          <tr v-for="row in rows" :key="row.rowIndex">
            <td>{{ row.t }}</td><td>{{ row.chr }}</td><td>{{ row.skill }}</td>
            <td>{{ row.hitCount }}</td><td>{{ format.format(row.direct) }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </main>
</template>
