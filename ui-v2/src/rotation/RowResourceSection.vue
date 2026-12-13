<script setup>
import { computed, ref } from 'vue'
import ResourceRuleEditor from './ResourceRuleEditor.vue'
import RowResourceAnomaly from './RowResourceAnomaly.vue'
import { anomalyBarText, blockingAnomalies, noteAnomalies } from './resourceAnomaly.js'

// 行编辑器的「资源」分区：生成 / 消耗 / 被动 / 异常处理收在一个可折叠区内。
//   · 结构：分区头（含异常计数）→ **异常集中展示（顶部）** → 资源规则编辑 → 插槽（调用方放流水/账本）。
//   · 判定不在本组件：异常条目来自 `result.resourceAnomalies`（唯一判定）的行切片。
//   · 视觉不重设计：沿用 fieldset/details 的既有样式变量，只做归位与折叠。
const props = defineProps({
  anomalies: { type: Array, default: () => [] },
  gen: { type: Array, default: () => [] },
  fixes: { type: Array, default: null },
  apply: Function,
  skill: String,
  skillName: String,
  rules: Object,
  applyRules: Function,
  ruleVisible: { type: Boolean, default: false },
})
const emit = defineEmits(['locate'])
const open = ref(true)
const view = computed(() => ({ items: props.anomalies, gen: props.gen, total: props.anomalies.length }))
const blocking = computed(() => blockingAnomalies(view.value).length)
const notes = computed(() => noteAnomalies(view.value).length)
const text = computed(() => anomalyBarText(view.value))
</script>

<template>
  <details class="row-resource-section" :open="open" data-row-resource-section @toggle="open = $event.target.open">
    <summary>
      资源（生成 / 消耗 / 被动 / 异常）
      <span v-if="blocking" class="section-badge is-blocking" data-section-blocking>{{ blocking }} 项待处置</span>
      <span v-else-if="notes" class="section-badge is-note" data-section-note>部分生成未知 {{ notes }}</span>
      <span v-else-if="gen.length" class="section-badge" data-section-gen>生成量未知 {{ gen.length }}</span>
      <small v-if="text && blocking" class="section-text">{{ text }}</small>
    </summary>
    <!-- 异常集中展示：先在资源区顶部把「待处置 / 已自动处理」讲清楚，再往下才是输入与规则 -->
    <RowResourceAnomaly :items="anomalies" :gen="gen" :fixes="fixes" :apply="apply" @locate="rowIndex => emit('locate', rowIndex)" />
    <ResourceRuleEditor v-if="ruleVisible" :skill="skill" :skill-name="skillName" :rules="rules" :apply="applyRules" />
    <slot />
  </details>
</template>

<style scoped>
.row-resource-section { margin: .5rem 0; padding: .2rem .4rem; border: 1px solid var(--line); border-radius: .4rem; }
.row-resource-section > summary { cursor: pointer; font-weight: 650; display: flex; flex-wrap: wrap; gap: .35rem; align-items: baseline; }
.section-badge { padding-inline: .3rem; border-radius: .25rem; border: 1px solid var(--line); font-size: .72rem; }
.section-badge.is-blocking { border-color: var(--danger, #ff9e95); color: var(--danger, #ff9e95); }
.section-badge.is-note { border-color: var(--accent); color: var(--accent); }
.section-text { color: var(--muted); font-weight: 400; }
</style>