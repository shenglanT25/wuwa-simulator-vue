<script setup>
import { computed, ref } from 'vue'
import AxisRowBadges from './AxisRowBadges.vue'
import ResourceDeltaBadge from './ResourceDeltaBadge.vue'
import { rowStatusBadges } from './axisRowBadges.js'

const props = defineProps({ row: Object, derivedCount: { type: Number, default: 0 }, anomaly: Object,
  deltas: { type: Array, default: () => [] }, rail: Boolean })
const open = ref(false)
const badges = computed(() => rowStatusBadges(props.row, props.derivedCount, props.anomaly))
const hasDetail = computed(() => badges.value.length > 0 || props.deltas.length > 0)
const fieldLines = computed(() => {
  const row = props.row ?? {}
  const lines = []
  if (row.mult != null && row.mult !== '') lines.push(`倍率：${row.mult}%`)
  if (row.times != null && Number(row.times) !== 1) lines.push(`次数：${row.times}`)
  if (row.res != null && Number(row.res) > 0) lines.push(`资源：${row.res}`)
  if (row.spend != null && row.spend !== '') lines.push(`消耗：${row.spend}`)
  if (row.pre != null && Number(row.pre) > 0) lines.push(`前置：${row.pre}`)
  if (row.flag) lines.push('前置满足：已勾选')
  if (row.skipBuffs || row.skipEffects || row.skipUtility) lines.push('本行跳过部分 Buff／效应／状态乘区')
  if (row.axisStartFields?.length) lines.push(`起手：${row.axisStartFields.join('、')}`)
  if (row.cond && Object.keys(row.cond).length) lines.push(`条件：${Object.entries(row.cond).map(([k, v]) => `${k}=${v}`).join(' ')}`)
  if (row.segPlan != null && row.segPlan !== '') lines.push('段计划：已设置')
  if (row.switchPolicy != null && row.switchPolicy !== '') lines.push('切人策略：已设置')
  return lines
})
</script>

<template>
  <div class="row-status-cell" :class="{ 'is-rail': rail }">
    <div class="row-status-summary">
      <AxisRowBadges :row="row" :derived-count="derivedCount" :anomaly="anomaly" />
      <ResourceDeltaBadge :deltas="deltas" />
    </div>
    <button v-if="hasDetail" type="button" class="row-status-toggle" :aria-expanded="open" @click.stop="open = !open">
      {{ open ? '收起详情' : '展开详情' }}
    </button>
    <div v-if="open" class="row-status-detail" role="region" aria-label="状态详情" @click.stop>
      <strong>状态详情</strong>
      <p v-if="badges.length"><b>标记：</b>{{ badges.join('、') }}</p>
      <ul v-if="fieldLines.length"><li v-for="line in fieldLines" :key="line">{{ line }}</li></ul>
      <ul v-if="deltas.length"><li v-for="item in deltas" :key="`${item.actor}:${item.key}`">{{ item.actor }} · {{ item.label }}：{{ item.before }} → {{ item.after }}（{{ item.badge }}）</li></ul>
      <p v-if="!fieldLines.length && !deltas.length">{{ row.event ? '事件行不产生伤害与资源消耗。' : '本行没有额外的显式设置。' }}</p>
    </div>
  </div>
</template>
