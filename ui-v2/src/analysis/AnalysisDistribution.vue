<script setup>
import { computed, ref } from 'vue'
import { damageDistribution } from './analysisLedger.js'
import { formatDamage, formatTime } from './axisAnalysis.js'
import DamageDonutChart from './DamageDonutChart.vue'
import ChainComposition from './ChainComposition.vue'
import {
  CHART_COLORS, DISTRIBUTION_DIMENSIONS, TIMING_MODES,
  buildChartSlices, filterRecordsForMode,
} from './damageComposition.js'

const props = defineProps({
  records: Array, effects: Boolean,
  snapshot: { type: Object, default: null },
  timing: { type: Object, default: null },
  range: { type: Object, default: null },
  actor: { type: String, default: 'all' },
})
const emit = defineEmits(['select'])
const dimension = ref('actor')
const timingMode = ref('ideal')
const scoped = computed(() => filterRecordsForMode(props.records, props.timing, timingMode.value, props.range))
const distribution = computed(() => damageDistribution(scoped.value.records, dimension.value))
const chartSlices = computed(() => buildChartSlices(distribution.value.items, 7))
const dimensionLabel = computed(() => DISTRIBUTION_DIMENSIONS.find(item => item.key === dimension.value)?.label ?? '按角色')
const scope = computed(() => scoped.value.scope)
const sliceColor = index => CHART_COLORS[index % CHART_COLORS.length]
const effectGroups = computed(() => {
  const groups = new Map()
  for (const item of props.records) {
    const group = groups.get(item.name) ?? { name: item.name, count: 0, total: null, first: null, last: null, layers: null, records: [] }
    group.count++
    if (item.damage !== null) group.total = (group.total ?? 0) + item.damage
    if (item.t !== null) {
      group.first = Math.min(group.first ?? item.t, item.t)
      group.last = Math.max(group.last ?? item.t, item.t)
    }
    if (Number.isFinite(item.effect.stacks)) group.layers = Math.max(group.layers ?? item.effect.stacks, item.effect.stacks)
    group.records.push(item)
    groups.set(item.name, group)
  }
  return [...groups.values()].sort((a, b) => (b.total ?? 0) - (a.total ?? 0))
})
const time = value => value === null ? '未记录' : `${formatTime(value)} 秒`
</script>

<template>
  <section v-if="!effects" class="analysis-distribution" aria-label="伤害构成明细">
    <div class="analysis-toolbar">
      <label>归类<select v-model="dimension" aria-label="伤害归类">
        <option v-for="item in DISTRIBUTION_DIMENSIONS" :key="item.key" :value="item.key">{{ item.label }}</option>
      </select></label>
      <label>统计口径<select v-model="timingMode" aria-label="统计口径" data-timing-mode>
        <option v-for="item in TIMING_MODES" :key="item.key" :value="item.key" :title="item.hint">{{ item.label }}</option>
      </select></label>
      <b>{{ scope.label }}伤害 {{ formatDamage(distribution.total) }}</b>
    </div>
    <p class="analysis-scope-note" data-distribution-scope>{{ scope.label }}：{{ scope.text }}<template v-if="scope.hint"> · {{ scope.hint }}</template></p>
    <p v-if="!distribution.items.length" class="analysis-empty">
      <template v-if="!scope.configured">{{ scope.text }}<template v-if="scope.hint">（{{ scope.hint }}）</template>，当前没有可统计的伤害。</template>
      <template v-else>当前范围没有伤害记录。</template>
    </p>
    <template v-else>
      <div class="analysis-distribution-visual">
        <DamageDonutChart :slices="chartSlices" :total="distribution.total" :initial-width="680" caption="合计伤害"
          :aria-label="`${scope.label} ${dimensionLabel}伤害占比环形图，共 ${chartSlices.length} 项，合计 ${formatDamage(distribution.total)}`" />
      </div>
      <table class="analysis-distribution-table">
        <thead><tr><th scope="col">来源（{{ dimensionLabel }}）</th><th scope="col">伤害</th><th scope="col">占比</th></tr></thead>
        <tbody><tr v-for="(item, index) in distribution.items" :key="item.key">
          <th scope="row"><i class="analysis-distribution-dot" :style="{ background: sliceColor(index) }" aria-hidden="true"></i>{{ item.label }}<span class="analysis-distribution-bar" aria-hidden="true"><i :data-tone="index % 4" :style="{ width: `${Math.max(0, Math.min(100, (item.ratio ?? 0) * 100))}%` }"></i></span></th>
          <td>{{ formatDamage(item.damage) }}</td><td>{{ item.ratio === null ? '—' : `${(item.ratio * 100).toFixed(1)}%` }}</td>
        </tr></tbody>
      </table>
    </template>
    <ChainComposition v-if="snapshot" :snapshot="snapshot" :timing="timing" :range="range"
      :dimension="dimension" :timing-mode="timingMode" :actor="actor" />
  </section>
  <section v-else class="analysis-effects" aria-label="异常效应账本">
    <h3>异常效应账本</h3>
    <p v-if="!effectGroups.length" class="analysis-empty">当前区间没有异常效应记录。</p>
    <details v-for="group in effectGroups" :key="group.name">
      <summary>{{ group.name }} <small>{{ group.total == null ? '伤害未记录' : formatDamage(group.total) }} · {{ group.count }} 条</small></summary>
      <p class="analysis-track-key">首次 {{ time(group.first) }} · 末次 {{ time(group.last) }} · 最高层数 {{ group.layers ?? '未记录' }}</p>
      <ul class="analysis-detail-list analysis-read-list"><li v-for="item in group.records" :key="item.key">
        <button type="button" class="analysis-text-button" @click="emit('select', item)">{{ time(item.t) }} · {{ item.actorName }}</button>
        <span>{{ item.effect.stacks == null ? '层数未记录' : `${item.effect.stacks} 层` }} · {{ item.damage == null ? '伤害未记录' : formatDamage(item.damage) }}</span>
      </li></ul>
    </details>
  </section>
</template>
