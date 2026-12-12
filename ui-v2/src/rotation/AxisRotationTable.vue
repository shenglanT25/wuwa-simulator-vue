<script setup>
import AxisRowFields from './AxisRowFields.vue'
import AxisRowBadges from './AxisRowBadges.vue'
import AxisFollowUpRow from './AxisFollowUpRow.vue'
import AxisBuffCell from './AxisBuffCell.vue'
import RowActions from './RowActions.vue'
import { formatDamage } from '../format/damage.js'

const props = defineProps({ rows: Array, visible: Array, before: Number, after: Number, members: Array, names: Map,
  rowMode: Function, rowSkills: Function, derivedFor: Function, derivedTitle: Function,
  highlightedKey: [Number, String], lastEditedKey: [Number, String],
  anomalyFor: Function, buffFor: Function,
  timerDisplay: Function, timerToActual: Function, countdown: Boolean,
  batchMode: Boolean, selectedKeys: Object, allSelected: Boolean })
const emit = defineEmits(['inspect', 'editEvent', 'update', 'action', 'openFollowUp', 'toggleSelect', 'toggleAll', 'locateBuff', 'filterBuff'])
function inspect(row, event) {
  if (event.target.closest('.row-actions, .axis-field, button, .batch-select')) return
  emit('inspect', row)
}
function isSelected(key) { return Boolean(props.selectedKeys?.has?.(key)) }
</script>

<template>
  <table class="rotation-table" :class="{ 'is-batch': batchMode }" :aria-rowcount="visible.length + 1" aria-label="输出轴">
    <thead><tr><th v-if="batchMode" class="batch-select"><input type="checkbox" aria-label="全选输出轴" :checked="allSelected" @change="emit('toggleAll', $event.target.checked)"></th><th>步</th><th>秒</th><th>角色</th><th>技能／事件</th><th class="axis-buff-col" scope="col">Buff 追踪</th><th class="row-hit-count">命中</th><th class="row-direct">直伤</th><th class="row-status">状态</th><th>操作</th></tr></thead>
    <tbody>
      <tr v-if="before" aria-hidden="true" class="rotation-spacer"><td :colspan="batchMode ? 10 : 9" :style="{ height: `${before}px` }"></td></tr>
      <template v-for="item in visible" :key="item.key">
        <tr v-if="item.kind === 'row'" :data-step="item.row.rowIndex + 1" :data-row-key="item.key" :data-event="item.row.event"
          :data-order-group="item.orderGroup" :data-order-edge="item.orderEdge"
          :class="{ 'is-inserted': highlightedKey === item.key, 'is-last-edited': lastEditedKey === item.key, 'is-selected': batchMode && isSelected(item.key) }"
          :aria-rowindex="item.row.rowIndex + 2" @click="inspect(item.row, $event)">
          <td v-if="batchMode" class="batch-select"><input type="checkbox" :aria-label="`选择第 ${item.row.rowIndex + 1} 步`" :checked="isSelected(item.key)" @click.stop @change="emit('toggleSelect', item.key, $event.target.checked, $event.shiftKey)"></td>
          <td>
            <div class="axis-step-cell">
              <button type="button" class="inspect-row" aria-haspopup="dialog" :aria-label="`检查第 ${item.row.rowIndex + 1} 步`" @click="emit('inspect', item.row)">{{ item.row.rowIndex + 1 }}</button>
              <span v-if="item.orderCount > 1" class="axis-order-badge" role="note" :title="item.orderTitle" :aria-label="item.orderTitle">{{ item.orderPosition }}/{{ item.orderCount }}</span>
            </div>
          </td>
          <AxisRowFields :row="item.row" :members="members" :names="names" :mode="rowMode(item.row)"
            :timer-display="timerDisplay" :timer-to-actual="timerToActual" :countdown="countdown"
            @commit="(field, value) => emit('update', item.key, field, value)" @event="emit('editEvent', item.row)" />
          <AxisBuffCell :entries="buffFor?.(item)" @locate="emit('locateBuff', $event)" @filter="emit('filterBuff', $event)" />
          <td class="row-hit-count">{{ item.row.event ? '—' : item.row.hitCount }}</td>
          <td class="row-direct">
            <span v-if="item.row.event" class="event-no-damage">不产生伤害</span>
            <template v-else>
              <span>{{ formatDamage(item.row.direct) }}</span>
              <small v-if="derivedFor(item.row)" class="followup-sum" :data-followup-sum="item.row.rowIndex" :title="derivedTitle(item.row)">
                派生 {{ derivedFor(item.row).count }} 击 · {{ formatDamage(derivedFor(item.row).total) }}
              </small>
            </template>
          </td>
          <td class="row-status">
            <AxisRowBadges :row="item.row" :derived-count="derivedFor(item.row)?.count ?? 0" :anomaly="anomalyFor?.(item.row.rowIndex)" />
          </td>
          <td>
            <RowActions :index="item.row.rowIndex" :count="rows.length" @edit="action => emit('action', action, item.row)" />
          </td>
        </tr>
        <AxisFollowUpRow v-else :item="item" :names="names" :batch-mode="batchMode" :buff-entries="buffFor?.(item)"
          @open="emit('openFollowUp', $event)" @locate-buff="emit('locateBuff', $event)" @filter-buff="emit('filterBuff', $event)" />
      </template>
      <tr v-if="after" aria-hidden="true" class="rotation-spacer"><td :colspan="batchMode ? 10 : 9" :style="{ height: `${after}px` }"></td></tr>
    </tbody>
  </table>
</template>
