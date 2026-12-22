<script setup>
import { computed, ref } from 'vue'
import CumulativeChart from './CumulativeChart.vue'
import BuffCoverageStrip from './BuffCoverageStrip.vue'
import AnalysisEvents from './AnalysisEvents.vue'
import { timelineDamageLane, timelineStepLanes } from './analysisTimeline.js'
import { analysisBuffRows } from './analysisBuffs.js'
import { inAnalysisRange, sliceAnalysisCurve } from './analysisLedger.js'
import { selectResourceSeries } from './axisDashboard.js'
import { formatDamage, formatTime } from './axisAnalysis.js'

const props = defineProps({ ledger: Object, curve: Object, windows: Array, range: Object, snapshot: Object,
  cursor: Number, selected: String, eatenBuffKeys: { type: Array, default: () => [] },
  readStepKeys: { type: Array, default: () => [] } })
const emit = defineEmits(['hover', 'select'])
const mode = ref('sec'), damage = ref('all'), layers = ref(true), showBuffs = ref(true)
const slotLabel = (member, index) => ({ main: '1号位', sub1: '2号位', sub2: '3号位' }[member.slot] ?? `${index + 1}号位`)
const slice = computed(() => sliceAnalysisCurve(props.curve.points, props.range))
const resources = computed(() => selectResourceSeries(props.snapshot.result, props.range))
const steps = computed(() => {
  const base = timelineStepLanes(props.ledger.steps, props.range)
  const lanes = props.snapshot.members.map((member, index) => {
    const lane = base.find(item => item.actor === member.key || item.actorName === member.name)
    return { actor: member.key, name: `${slotLabel(member, index)} · ${member.name}`,
      marks: (lane?.marks ?? []).map(marker => ({ t: marker.t, items: marker.own?.length ? marker.own : marker.items })) }
  })
  const coops = new Map()
  for (const record of props.ledger.records) {
    if (!record.hit || record.hit.coop !== true || !inAnalysisRange(record.t, props.range)) continue
    const key = record.actor ?? 'unknown'
    if (!coops.has(key)) coops.set(key, { actor: record.actor, name: `协同攻击 · ${record.actorName}`, marks: new Map() })
    const lane = coops.get(key)
    const marker = lane.marks.get(record.t) ?? { t: record.t, items: [] }
    marker.items.push(record)
    lane.marks.set(record.t, marker)
  }
  for (const lane of coops.values()) lanes.push({ actor: lane.actor, name: lane.name, marks: [...lane.marks.values()] })
  return lanes
})
const rail = computed(() => timelineDamageLane(props.ledger.records, props.range, mode.value, damage.value))
const buffs = computed(() => analysisBuffRows(props.windows, props.range))
const times = computed(() => [...props.ledger.steps, ...props.ledger.records]
  .filter(item => inAnalysisRange(item.t, props.range))
  .sort((a, b) => a.t - b.t))
function selectTime(time) {
  const items = props.ledger.records.filter(record => record.t === time)
  if (items.length === 1) emit('select', items[0])
  else if (items.length) emit('select', { key: `time:${time}`, kind: 'same-time', t: time, items })
}
</script>

<template>
  <section class="analysis-timeline" aria-label="联动时间线">
    <div class="analysis-chart-aligned">
      <CumulativeChart :points="slice.points" :baseline="slice.baseline" :range="range" :cursor="cursor"
        :resource-series="resources" :stack-line="layers" @hover="emit('hover', $event)" @select-time="selectTime" />
    </div>
    <p v-if="curve.untimed || curve.unexplained" class="analysis-track-key">
      <template v-if="curve.untimed">时间未记录的伤害 {{ formatDamage(curve.untimed) }}。 </template>
      <template v-if="curve.unexplained">总账与明细差额 {{ formatDamage(curve.unexplained) }}。 </template>
      曲线按有记录的时点绘制。
    </p>
    <div class="analysis-toolbar analysis-track-controls">
      <label>伤害轨<select v-model="damage"><option value="all">全部</option><option value="direct">直接命中</option><option value="derived">派生／追加</option><option value="effect">效应</option></select></label>
      <label>粒度<select v-model="mode"><option value="sec">按秒</option><option value="hit">逐条</option></select></label>
      <label class="analysis-check"><input v-model="showBuffs" type="checkbox" /> 显示 Buff 轨道</label>
      <label v-if="resources.length" class="analysis-check"><input v-model="layers" type="checkbox" /> 显示焰光／余烬</label>
    </div>
    <div class="analysis-track-scroll" tabindex="0" aria-label="逐秒轨道">
      <BuffCoverageStrip :damage-lane="rail" :step-lanes="steps" :buff-rows="showBuffs ? buffs : []" :show-buffs="showBuffs"
        :highlight-keys="eatenBuffKeys" :read-step-keys="readStepKeys" :range="range" :members="snapshot.members" :cursor="cursor" :selected="selected"
        @hover="emit('hover', $event)" @select="emit('select', $event)" />
    </div>
    <p v-if="cursor != null" class="analysis-cursor-time">游标 {{ formatTime(cursor) }} 秒</p>
    <details><summary>查看所选区间的时间清单</summary>
      <AnalysisEvents :records="times" :selected="selected" label="时间清单" @select="emit('select', $event)" />
    </details>
  </section>
</template>
