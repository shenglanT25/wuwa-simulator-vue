<script setup>
import AxisAddRowMenu from './AxisAddRowMenu.vue'
import AxisBadgeLegend from './AxisBadgeLegend.vue'
import { formatDamage } from '../format/damage.js'

defineProps({ count: Number, direct: Number, effect: Number, rows: Array, members: Array, appendSkill: Function,
  followUpCount: Number, unknownCount: Number, showFollowUps: Boolean, orderGroupCount: Number })
const emit = defineEmits(['addEvent', 'toggleFollowUps', 'health'])
</script>

<template>
  <header class="rotation-heading">
    <div class="axis-title"><h2 id="rotation-title">输出轴 <small>{{ count }} 步</small></h2>
      <button type="button" class="add-row-trigger" data-axis-health aria-haspopup="dialog" @click="emit('health')">轴体检</button>
    </div>
    <p>直伤 {{ formatDamage(direct) }} · 效应 {{ formatDamage(effect) }}</p>
    <p class="axis-kind-hint">技能行产生伤害；事件行只记录战斗事件，不产生伤害或命中。</p>
    <div class="heading-actions">
      <AxisAddRowMenu :rows="rows" :members="members" :append-skill="appendSkill" @add-event="emit('addEvent')" />
      <AxisBadgeLegend />
      <span v-if="orderGroupCount" class="axis-order-key" title="同一秒内的多个轴行按轴内先后顺序执行">同刻 1/3 · 按轴内顺序</span>
      <button v-if="followUpCount || unknownCount" type="button" class="followup-toggle"
        :aria-pressed="showFollowUps" @click="emit('toggleFollowUps')">
        自动派生 {{ followUpCount }} 笔<template v-if="unknownCount"> · 未确认 {{ unknownCount }} 笔</template>
      </button>
    </div>
  </header>
</template>

<style scoped>
.axis-title { display: flex; align-items: center; gap: .65rem; }
</style>
