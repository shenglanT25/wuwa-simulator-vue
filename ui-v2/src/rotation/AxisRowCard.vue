<script setup>
import { ref } from 'vue'
import AxisTimeInput from './AxisTimeInput.vue'
import AxisSkillSelect from './AxisSkillSelect.vue'
import RowActions from './RowActions.vue'
import RowStatusCell from './RowStatusCell.vue'
import { eventLabel, eventSummary } from './axisEvent.js'
import { menuFitsAbove } from './popoverPlacement.js'
import { formatDamage } from '../format/damage.js'

const props = defineProps({ row: Object, names: Map, skills: Array, mode: String, description: String,
  derived: Object, rowCount: Number, highlighted: Boolean, lastEdited: Boolean,
  anomaly: Object,
  batchMode: Boolean, selected: Boolean,
  orderGroup: Number, orderCount: Number, orderPosition: Number, orderEdge: String, orderTitle: String,
  timerDisplay: Function, timerToActual: Function, countdown: Boolean })
const emit = defineEmits(['inspect', 'editEvent', 'update', 'action', 'toggleSelect'])
function inspect(event) {
  if (event.target.closest('.row-actions, .card-time, .card-more, button, select, .batch-select')) return
  emit(props.row.event ? 'editEvent' : 'inspect')
}
function derivedTitle() {
  const item = props.derived
  if (!item) return ''
  return `派生 ${item.count} 击 · 合计 ${formatDamage(item.total)}`
}
// 「更多」菜单使用固定定位，避免被手机卡片的横向滚动容器裁剪。
const menuDown = ref(false)
const menuStyle = ref({})
function placeMenu(event) {
  const details = event.currentTarget
  menuDown.value = false
  menuStyle.value = {}
  if (!details.open) return
  const viewport = details.closest('.rotation-viewport')
  const summary = details.querySelector('summary')
  if (!summary) return
  const rect = summary.getBoundingClientRect()
  const viewportTop = viewport?.getBoundingClientRect().top ?? 0
  const viewportBottom = viewport?.getBoundingClientRect().bottom ?? globalThis.innerHeight
  const spaceAbove = rect.top - Math.max(viewportTop, 0)
  const spaceBelow = Math.min(viewportBottom, globalThis.innerHeight) - rect.bottom
  menuDown.value = !menuFitsAbove(spaceAbove) && spaceBelow >= spaceAbove
  const right = Math.max(8, (globalThis.innerWidth ?? 0) - rect.right)
  if (menuDown.value) menuStyle.value = { position: 'fixed', right: `${right}px`, top: `${Math.round(rect.bottom + 4)}px`, left: 'auto', bottom: 'auto' }
  else menuStyle.value = { position: 'fixed', right: `${right}px`, bottom: `${Math.round((globalThis.innerHeight ?? 0) - rect.top + 4)}px`, top: 'auto', left: 'auto' }
}
</script>

<template>
  <li :data-step="row.rowIndex + 1" :data-row-key="row.key" :data-event="row.event"
    :data-order-group="orderGroup" :data-order-edge="orderEdge"
    :class="{ 'is-inserted': highlighted, 'is-last-edited': lastEdited, 'is-selected': batchMode && selected }" :aria-posinset="row.rowIndex + 1" :aria-setsize="rowCount">
    <article @click="inspect">
      <div class="card-main">
        <div class="card-step-cell">
          <label v-if="batchMode" class="batch-select" @click.stop @change.stop="emit('toggleSelect', row.key, $event.target.checked, $event.shiftKey)">
            <input type="checkbox" :aria-label="`选择第 ${row.rowIndex + 1} 步`" :checked="selected">
          </label>
          <button type="button" class="inspect-row card-step" aria-haspopup="dialog" :aria-label="`打开第 ${row.rowIndex + 1} 步行检查器`" @click="emit('inspect')">第 {{ row.rowIndex + 1 }} 步</button>
          <span v-if="orderCount > 1" class="axis-order-badge" role="note" :title="orderTitle" :aria-label="orderTitle">{{ orderPosition }}/{{ orderCount }}</span>
        </div>
        <div v-if="row.event" class="card-skill event-card">
          <span class="card-title" :title="eventSummary(row)">
            <strong><span class="axis-kind is-event">事件</span> · {{ eventLabel(row) }}</strong><small v-if="eventSummary(row)">{{ eventSummary(row) }}</small>
          </span>
        </div>
        <div v-else-if="row.skill === '进战'" class="card-skill marker-card">
          <span class="card-title"><strong><span class="axis-kind is-marker">标记</span> · 进战标记</strong></span>
          <select :aria-label="`第 ${row.rowIndex + 1} 步进战标记`" :value="row.skill"
            @change="emit('update', 'skill', $event.target.value)">
            <option value="进战">进战标记</option>
            <option v-for="item in skills" :key="item.id" :value="item.id">改为技能 · {{ item.name || '技能名称未记录' }}</option>
          </select>
        </div>
        <div v-else class="card-skill">
          <span class="card-title" :title="description">
            <strong><span class="axis-kind is-skill">技能</span> · {{ names.get(row.chr) ?? row.chr }} · {{ row.skill }}</strong><small v-if="description" v-bind="mode ? { class: 'card-mode-tag' } : {}">{{ description }}</small>
          </span>
          <AxisSkillSelect :skill="row.skill" :skills="skills" :step="row.rowIndex + 1" @commit="value => emit('update', 'skill', value)" />
        </div>
        <strong v-if="row.event" class="card-event">不产生伤害</strong>
        <strong v-else class="card-damage">{{ formatDamage(row.direct) }}</strong>
      </div>
      <div class="card-edit">
        <label class="card-time">{{ countdown ? '剩余' : '秒' }}
          <AxisTimeInput :time="row.t" :display-time="timerDisplay ? timerDisplay(row.t) : row.t"
            :countdown="countdown" :to-actual="timerToActual" :step="row.rowIndex + 1" @commit="value => emit('update', 't', value)" />
        </label>
        <span class="card-meta" :title="derivedTitle()">
          <template v-if="row.event">事件行 · 无命中</template>
          <template v-else>{{ row.hitCount }} 命中<template v-if="derived"> · 派生 {{ derived.count }} 击</template></template>
        </span>
        <button type="button" class="card-edit-button" @click="emit(row.event ? 'editEvent' : 'inspect')">编辑</button>
        <details class="card-more" @click.stop @toggle="placeMenu">
          <summary aria-label="更多操作">更多</summary>
          <div class="card-more-menu" :class="{ 'is-down': menuDown }" :style="menuStyle">
            <RowActions :index="row.rowIndex" :count="rowCount" @edit="action => emit('action', action)" />
          </div>
        </details>
        <div class="card-status-rail" aria-label="本行状态">
          <RowStatusCell :row="row" :derived-count="derived?.count ?? 0" :anomaly="anomaly" :deltas="row.resourceDeltas" rail />
        </div>
      </div>
    </article>
  </li>
</template>
