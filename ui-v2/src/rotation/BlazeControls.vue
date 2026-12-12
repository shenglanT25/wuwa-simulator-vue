<script setup>
import { computed } from 'vue'
import ResourceAutoReadout from './ResourceAutoReadout.vue'

const props = defineProps({ before: [Number, String], spend: [Number, String], rule: Object })
const beforeValues = computed(() => {
  const trace = props.rule.trace
  if (!trace || trace.manualBefore != null) return []
  return [['释放前余额（转化前）', trace.beforeEffects], ...gains.value]
})
const spendValues = computed(() => {
  const trace = props.rule.trace
  return trace?.requestedSpend == null ? [['实际扣除', trace?.spent]] : []
})
const gains = computed(() => {
  const trace = props.rule.trace
  if (!trace) return []
  return [['效应转化入账', trace.conversions?.reduce((sum, item) => sum + item.gained, 0)],
    ['动作入账', trace.actionGain], ['六链回补', trace.refill]]
})
const emit = defineEmits(['change'])
</script>

<template>
  <section class="blaze-controls" aria-label="焰光设置">
    <div class="blaze-control">
      <label>释放前焰光
        <select :value="before == null ? 'auto' : 'manual'"
          @change="emit('change', 'blazeBefore', $event.target.value === 'auto' ? null : rule.before)">
          <option value="auto">自动</option>
          <option value="manual">手动</option>
        </select>
      </label>
      <ResourceAutoReadout v-if="before == null" :values="beforeValues" />
      <input v-else type="number" data-edit-resource min="0" max="150" step="1" required
        aria-label="手填释放前焰光点数" :value="before" @input="emit('change', 'blazeBefore', $event.target.value)">
    </div>
    <div v-if="rule.canSpend" class="blaze-control">
      <label>实际消耗焰光
        <select :value="spend == null ? 'auto' : 'manual'"
          @change="emit('change', 'spend', $event.target.value === 'auto' ? null : rule.spent)">
          <option value="auto">自动</option>
          <option value="manual">手动</option>
        </select>
      </label>
      <ResourceAutoReadout v-if="spend == null" :values="spendValues" />
      <input v-else type="number" data-edit-resource min="0" step="1" required
        aria-label="手填实际消耗焰光点数" :value="spend" @input="emit('change', 'spend', $event.target.value)">
    </div>
    <p>释放前焰光自动沿用本轴结算，手填可设为 0，本行池上限 {{ rule.cap }} 点。</p>
    <p v-if="rule.canSpend">{{ rule.autoSpend ? '自动消耗仅在资源列为 0 时启用。' : '本动作自动档不扣焰光。' }}手填按池内余量和 {{ rule.spendCap }} 点上限扣除，填 0 请求不扣。</p>
  </section>
</template>

<style scoped>
.blaze-controls { display: grid; gap: .35rem; margin-block: .5rem; }
.blaze-control, label { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem; }
label { font-size: .85rem; }
input { width: 6rem; }
p { margin: 0; font-size: .8rem; color: var(--muted); }
</style>
