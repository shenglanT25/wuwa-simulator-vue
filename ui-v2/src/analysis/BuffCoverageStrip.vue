<script setup>
import { computed } from 'vue'
import { formatDamage, formatTime } from './axisAnalysis.js'
import { timelinePercent } from './chartCoordinates.js'

const props = defineProps({ damageLane: Object, buffLanes: Array, buffRows: Array, stepLanes: Array, range: Object,
  members: Array, cursor: Number, selected: String, showBuffs: { type: Boolean, default: true },
  highlightKeys: { type: Array, default: () => [] }, readStepKeys: { type: Array, default: () => [] } })
const emit = defineEmits(['hover', 'select'])
const percent = time => timelinePercent(time, props.range)
const x = time => `${percent(time)}%`
const tone = key => {
  const index = props.members.findIndex(member => [member.key, member.name].includes(key))
  return index < 0 ? 3 : index
}
const highlighted = computed(() => new Set(props.highlightKeys ?? []))
const readSteps = computed(() => new Set(props.readStepKeys ?? []))
const rows = computed(() => props.buffRows !== undefined
  ? props.buffRows
  : (props.buffLanes ?? []).map(lane => ({ key: lane.key, label: lane.label, categoryLabel: lane.label,
    actor: lane.actor, bars: lane.tracks.flat() })))
const cursorStyle = computed(() => Number.isFinite(props.cursor) && props.cursor >= props.range.start && props.cursor <= props.range.end
  ? { left: x(props.cursor) } : null)
const damageLabel = item => item.kind === 'second'
  ? `${item.second} 秒段 · ${item.items.length} 条 · ${formatDamage(item.damage)}`
  : `${formatTime(item.t)} 秒 · ${item.actorName} · ${item.name} · ${formatDamage(item.damage)}`
const itemLabel = item => item.kind === 'step'
  ? `第 ${item.rowIndex + 1} 步 · ${item.actorName} · ${item.name}`
  : `协同 · ${item.actorName} · ${item.name}`
const stepLabel = marker => marker.items.map(itemLabel).join('、')
const windowLabel = item => `${item.name} · ${formatTime(item.start)} 秒起${item.exact ? ` · ${formatTime(item.visualEnd)} 秒止` : ' · 结束待确认'} · ${item.label} · ${item.reads.length} 条已关联命中${highlighted.value.has(item.key) ? ' · 本技能吃到' : ''}`
const height = item => `${Math.max(3, Math.sqrt(Math.abs(item.damage) / props.damageLane.max) * 100)}%`
const width = item => `${percent(item.end) - percent(item.t)}%`
const rowEaten = row => row.bars.some(item => highlighted.value.has(item.key))
const barEaten = item => highlighted.value.has(item.key)
function selectSteps(marker) {
  emit('select', marker.items.length === 1 ? marker.items[0] : { ...marker, kind: 'same-time', key: `steps:${marker.items[0].key}` })
}
</script>

<template>
  <section class="analysis-tracks" :class="{ 'has-buff-focus': highlighted.size > 0, 'has-step-focus': readSteps.size > 0 }"
    aria-label="伤害、轴步与 Buff 轨道" @pointerleave="emit('hover', null)">
    <div class="analysis-plot-grid analysis-track-row">
      <span class="analysis-track-label">伤害</span>
      <div class="analysis-track damage-track">
        <div v-if="cursorStyle" class="analysis-crosshair" :style="cursorStyle" aria-hidden="true"></div>
        <button v-for="item in damageLane.items" :key="item.key" type="button" class="damage-point"
          :class="{ 'analysis-mark--point': item.kind !== 'second' || item.end === item.t }"
          :aria-pressed="selected === item.key" :aria-label="damageLabel(item)" :title="damageLabel(item)"
          :data-tone="tone(item.actor)" :style="{ left: x(item.t), width: item.kind === 'second' ? width(item) : '', height: height(item) }"
          @pointerenter="emit('hover', item.t)" @focus="emit('hover', item.t)" @blur="emit('hover', null)" @click="emit('select', item)">
          <span v-if="item.parts?.length" class="analysis-damage-parts" aria-hidden="true">
            <i v-for="part in item.parts" :key="part.key" :data-tone="tone(part.key)" :style="{ flex: Math.abs(part.damage) }"></i>
          </span>
        </button>
        <span v-if="!damageLane.items.length" class="track-empty">区间内无伤害记录</span>
      </div>
    </div>
    <div v-for="lane in stepLanes" :key="lane.actor" class="analysis-plot-grid analysis-track-row">
      <span class="analysis-track-label" :data-tone="tone(lane.actor)">{{ lane.name }}</span>
      <div class="analysis-track step-track">
        <div v-if="cursorStyle" class="analysis-crosshair" :style="cursorStyle" aria-hidden="true"></div>
        <button v-for="marker in lane.marks" :key="marker.t" type="button" class="analysis-step-mark" :data-tone="tone(marker.actor ?? lane.actor)"
          :class="{ 'is-event': marker.items.every(item => item.row?.event), 'is-cluster': marker.items.length > 1,
            'is-buff-read': marker.items.some(item => readSteps.has(item.key)) }"
          :aria-pressed="marker.items.some(item => item.key === selected) || selected === `steps:${marker.items[0].key}`"
          :style="{ left: x(marker.t) }" :title="stepLabel(marker)" :aria-label="`${formatTime(marker.t)} 秒 · ${stepLabel(marker)}`"
          @pointerenter="emit('hover', marker.t)" @focus="emit('hover', marker.t)" @blur="emit('hover', null)" @click="selectSteps(marker)">
          <span v-if="marker.items.length > 1">{{ marker.items.length }}</span>
        </button>
      </div>
    </div>
    <h4 v-if="showBuffs" class="analysis-buff-lane-title">Buff 覆盖率</h4>
    <div v-for="row in rows" :key="row.key" class="analysis-plot-grid analysis-track-row analysis-buff-row"
      :class="{ 'is-eaten': rowEaten(row), 'is-muted': highlighted.size > 0 && !rowEaten(row) }">
      <span class="analysis-track-label analysis-buff-category" :data-tone="tone(row.actor)" :title="row.categoryLabel">{{ row.categoryLabel }}</span>
      <div class="analysis-track buff-track">
        <div v-if="cursorStyle" class="analysis-crosshair" :style="cursorStyle" aria-hidden="true"></div>
        <div class="analysis-buff-track">
          <button v-for="item in row.bars" :key="item.key" type="button" class="buff-span"
            :class="{ 'is-uncertain': !item.exact, 'analysis-mark--point': item.left === item.right,
              'is-at-cursor': cursor != null && cursor >= item.left && cursor <= item.right,
              'is-eaten': barEaten(item) }"
            :aria-pressed="selected === item.key" :data-tone="tone(item.actor)" :title="windowLabel(item)" :aria-label="windowLabel(item)"
            :style="{ left: x(item.left), width: `${percent(item.right) - percent(item.left)}%` }"
            @pointerenter="emit('hover', item.marker ?? item.left)" @focus="emit('hover', item.marker ?? item.left)"
            @blur="emit('hover', null)" @click="emit('select', { ...item, kind: 'window', t: item.marker ?? item.left })"></button>
          <span v-for="item in row.bars.filter(window => window.marker !== null)" :key="`${item.key}:trigger`" aria-hidden="true"
            class="analysis-trigger-dot" :style="{ left: x(item.marker) }" :data-tone="tone(item.actor)"></span>
          <template v-for="item in row.bars.filter(window => window.key === selected)" :key="`${item.key}:reads`">
            <span v-for="time in [...new Set(item.reads.map(read => read.record.t))].filter(t => t != null && t >= range.start && t <= range.end)" :key="time"
              class="analysis-read-mark" :style="{ left: x(time) }" aria-hidden="true"></span>
          </template>
        </div>
      </div>
      <span class="analysis-buff-name-label" :data-tone="tone(row.actor)" :title="`${row.categoryLabel} · ${row.label}`">
        <i class="analysis-buff-leader" aria-hidden="true"></i><span>{{ row.label }}</span>
      </span>
    </div>
    <p v-if="!showBuffs" class="analysis-track-key">Buff 轨道已隐藏，可在上方重新开启。</p>
    <p v-else-if="!rows.length" class="analysis-empty">当前范围没有可定位的 Buff 窗口。</p>
    <p v-else class="analysis-track-key">圆点为触发时刻，虚线为边界待确认；选中轴步后仅高亮「本技能吃到」的 Buff 窗口。</p>
  </section>
</template>
