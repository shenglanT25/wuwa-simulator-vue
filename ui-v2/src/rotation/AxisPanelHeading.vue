<script setup>
import AxisAddRowMenu from './AxisAddRowMenu.vue'
import AxisBadgeLegend from './AxisBadgeLegend.vue'

defineProps({ count: Number, direct: Number, effect: Number, rows: Array, members: Array, appendSkill: Function,
  followUpCount: Number, unknownCount: Number, showFollowUps: Boolean, orderGroupCount: Number })
const emit = defineEmits(['addEvent', 'toggleFollowUps'])
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
</script>

<template>
  <header class="rotation-heading">
    <h2 id="rotation-title">输出轴 <small>{{ count }} 步</small></h2>
    <p>直伤 {{ format.format(direct) }} · 效应 {{ format.format(effect) }}</p>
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
