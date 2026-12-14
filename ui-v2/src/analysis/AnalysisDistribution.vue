<script setup>
import { computed, ref } from 'vue'
import { damageDistribution } from './analysisLedger.js'
import { formatDamage, formatTime } from './axisAnalysis.js'

const props = defineProps({ records: Array, effects: Boolean })
const emit = defineEmits(['select'])
const dimension = ref('actor')
const distribution = computed(() => damageDistribution(props.records, dimension.value))
const chartColors = ['var(--chart-1, var(--accent))', 'var(--chart-2, var(--info))', 'var(--chart-3, var(--success))',
  'var(--chart-4, var(--violet))', 'var(--warning)', 'var(--danger)', 'var(--muted)', 'var(--accent-strong, var(--accent))']
const sliceColor = index => chartColors[index % chartColors.length]
const chartSlices = computed(() => {
  const items = distribution.value.items.filter(item => (item.ratio ?? 0) > 0)
  const top = items.slice(0, 7).map((item, index) => ({ ...item, color: sliceColor(index) }))
  const rest = items.slice(7)
  if (!rest.length) return top
  const damage = rest.reduce((sum, item) => sum + item.damage, 0)
  const total = distribution.value.total
  return [...top, { key: '__other', label: `其他 ${rest.length} 项`, damage, ratio: total ? damage / total : null, color: sliceColor(7) }]
})
const donutStyle = computed(() => {
  let cursor = 0
  const stops = []
  for (const slice of chartSlices.value) {
    const span = Math.max(0, (slice.ratio ?? 0) * 100)
    if (!span) continue
    stops.push(`${slice.color} ${cursor.toFixed(3)}% ${(cursor + span).toFixed(3)}%`)
    cursor += span
  }
  return stops.length ? { background: `conic-gradient(${stops.join(', ')})` } : {}
})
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
    groups.set(group.name, group)
  }
  return [...groups.values()].sort((a, b) => (b.total ?? 0) - (a.total ?? 0))
})
const time = value => value === null ? '未记录' : `${formatTime(value)} 秒`
</script>

<template>
  <section v-if="!effects" class="analysis-distribution" aria-label="伤害构成明细">
    <div class="analysis-toolbar">
      <label>归类<select v-model="dimension"><option value="actor">按角色</option><option value="skill">按技能</option>
        <option value="type">按伤害类型</option><option value="element">按属性</option></select></label>
      <b>所选区间伤害 {{ formatDamage(distribution.total) }}</b>
    </div>
    <p v-if="!distribution.items.length" class="analysis-empty">当前范围没有伤害记录。</p>
    <template v-else>
      <div class="analysis-distribution-visual">
        <div class="analysis-donut-wrap">
          <div class="analysis-donut" :style="donutStyle" role="img" :aria-label="`伤害占比环图，共 ${chartSlices.length} 项`">
            <span><b>{{ formatDamage(distribution.total) }}</b><small>合计伤害</small></span>
          </div>
        </div>
        <ul class="analysis-distribution-legend" aria-label="伤害占比图例">
          <li v-for="slice in chartSlices" :key="slice.key">
            <i :style="{ background: slice.color }" aria-hidden="true"></i>
            <span class="legend-label">{{ slice.label }}</span>
            <b>{{ formatDamage(slice.damage) }}</b>
            <small>{{ slice.ratio === null ? '—' : `${(slice.ratio * 100).toFixed(1)}%` }}</small>
          </li>
        </ul>
      </div>
      <table class="analysis-distribution-table">
        <thead><tr><th scope="col">来源</th><th scope="col">伤害</th><th scope="col">占比</th></tr></thead>
        <tbody><tr v-for="(item, index) in distribution.items" :key="item.key">
          <th scope="row"><i class="analysis-distribution-dot" :style="{ background: sliceColor(index) }" aria-hidden="true"></i>{{ item.label }}<span class="analysis-distribution-bar" aria-hidden="true"><i :data-tone="index % 4" :style="{ width: `${Math.max(0, Math.min(100, (item.ratio ?? 0) * 100))}%` }"></i></span></th>
          <td>{{ formatDamage(item.damage) }}</td><td>{{ item.ratio === null ? '—' : `${(item.ratio * 100).toFixed(1)}%` }}</td>
        </tr></tbody>
      </table>
    </template>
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
