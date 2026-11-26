<script setup>
import { computed, ref, watch } from 'vue'
import { formatDamage, formatTime, groupBySecond } from './axisAnalysis.js'

const props = defineProps({ events: Array })
const emit = defineEmits(['inspect'])
const mode = ref('hit')
const second = ref(null)
const page = ref(0)
const pageSize = 30
const seconds = computed(() => mode.value === 'second' ? groupBySecond(props.events) : [])
const bucket = computed(() => seconds.value.find(group => group.second === second.value) ?? seconds.value[0])
const records = computed(() => mode.value === 'second' ? bucket.value?.events ?? [] : props.events)
const visible = computed(() => records.value.slice(page.value * pageSize, (page.value + 1) * pageSize))
watch([mode, second, () => props.events], () => { page.value = 0 })
</script>

<template>
  <section aria-label="伤害明细">
    <header class="event-controls">
      <h3>伤害明细</h3>
      <label>查看方式 <select v-model="mode"><option value="hit">逐击</option><option value="second">按秒</option></select></label>
      <label v-if="mode === 'second' && bucket">秒段
        <select :value="bucket.second" @change="second = Number($event.target.value)">
          <option v-for="group in seconds" :key="group.second" :value="group.second">
            {{ group.second }}–{{ group.second + 1 }} 秒 · {{ formatDamage(group.damage) }}
          </option>
        </select>
      </label>
    </header>
    <p v-if="!records.length">没有符合当前条件的伤害记录。</p>
    <table v-else class="analysis-events">
      <thead><tr><th>秒</th><th>伤害来源</th><th>伤害</th><th>轴行</th></tr></thead>
      <tbody>
        <tr v-for="event in visible" :key="event.key" :data-event="event.key">
          <td>{{ formatTime(event.t) }}</td><td>{{ event.label }}</td><td>{{ formatDamage(event.damage) }}</td>
          <td><button v-if="event.rowIndex !== null" type="button" @click="emit('inspect', event)">第 {{ event.rowIndex + 1 }} 步</button>
            <span v-else>{{ event.kind === 'effect' ? '效应账本' : '无归属轴行' }}</span></td>
        </tr>
      </tbody>
    </table>
    <div v-if="records.length > pageSize" class="event-controls">
      <button type="button" :disabled="page === 0" @click="page--">上一页</button>
      <span>第 {{ page + 1 }} / {{ Math.ceil(records.length / pageSize) }} 页</span>
      <button type="button" :disabled="(page + 1) * pageSize >= records.length" @click="page++">下一页</button>
    </div>
  </section>
</template>

<style scoped>
.event-controls { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem; margin-block: .45rem; }
.analysis-events th:first-child { width: 12%; }
.analysis-events th:nth-child(2) { width: 43%; }
.analysis-events th:last-child { width: 24%; }
</style>
