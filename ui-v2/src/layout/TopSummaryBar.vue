<script setup>
import { computed } from 'vue'
import { selectSummary } from '../engine/selectors.js'
import CharacterDamageDialog from '../analysis/CharacterDamageDialog.vue'
const props = defineProps({ result: Object, members: Array })
const summary = computed(() => selectSummary(props.result, props.members))
const integer = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })
</script>

<template>
  <section class="summary" aria-label="伤害总览">
    <div class="summary-actions"><CharacterDamageDialog :result="result" :members="members" /></div>
    <div aria-live="polite">
      <dl class="summary-values">
        <div><dt>总伤害</dt><dd data-total>{{ integer.format(result.total) }}</dd></div>
        <div><dt>平均 DPS</dt><dd>{{ integer.format(summary.dps) }}</dd></div>
        <div><dt>耗时</dt><dd>{{ result.duration.toFixed(1) }} 秒</dd></div>
      </dl>
      <div class="share-bar" aria-hidden="true">
        <span v-for="(item, index) in summary.shares" :key="item.name" :class="`share-${index}`" :style="{ flex: item.share }"></span>
      </div>
      <ul class="share-legend" aria-label="总伤占比">
        <li v-for="(item, index) in summary.shares" :key="item.name"><i :class="`share-${index}`"></i>{{ item.name }} {{ (item.share * 100).toFixed(1) }}%</li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.summary-actions { display: flex; justify-content: flex-end; margin-bottom: .25rem; }
</style>
