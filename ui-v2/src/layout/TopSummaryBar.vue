<script setup>
import { computed, ref } from 'vue'
import { selectSummary } from '../engine/selectors.js'
import CharacterDamageDialog from '../analysis/CharacterDamageDialog.vue'
const props = defineProps({ result: Object, members: Array, timingSummary: Object })
const detailsExpanded = ref(false)
const summary = computed(() => selectSummary(props.result, props.members))
const timingValues = computed(() => {
  const timing = props.timingSummary
  if (!timing) return []
  return [
    ['实战窗口伤害', timing.practicalDamage], ['超时伤害', timing.overtimeDamage],
    ['启动段伤害', timing.startupDamage], ['单轮循环伤害', timing.loopDamage],
    ['实战 DPS', timing.practicalDps], ['循环 DPS', timing.loopDps], ['理想 DPS', timing.idealDps],
  ].filter(([, value]) => value != null).map(([label, value]) => ({ label, value }))
})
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
      <div id="summary-details" class="summary-details" :class="{ collapsed: !detailsExpanded }">
        <dl v-if="timingValues.length" class="timing-values" aria-label="三窗口伤害与 DPS">
          <div v-for="item in timingValues" :key="item.label"><dt>{{ item.label }}</dt><dd>{{ integer.format(item.value) }}</dd></div>
        </dl>
        <div class="share-bar" aria-hidden="true">
          <span v-for="(item, index) in summary.shares" :key="item.name" :class="`share-${index}`" :style="{ flex: item.share }"></span>
        </div>
        <ul class="share-legend" aria-label="总伤占比">
          <li v-for="(item, index) in summary.shares" :key="item.name"><i :class="`share-${index}`"></i>{{ item.name }} {{ (item.share * 100).toFixed(1) }}%</li>
        </ul>
      </div>
      <button class="summary-toggle" type="button" :aria-expanded="detailsExpanded" aria-controls="summary-details"
        @click="detailsExpanded = !detailsExpanded">{{ detailsExpanded ? '收起' : '展开更多' }}</button>
    </div>
  </section>
</template>

<style scoped>
.summary-actions { display: flex; justify-content: flex-end; margin-bottom: .25rem; }
.summary-toggle { display: none; }
.timing-values { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .3rem .5rem; margin: .45rem 0 0; }
.timing-values div { min-width: 0; padding-top: .3rem; border-top: 1px solid var(--line); }
.timing-values dt { font-size: .72rem; }
.timing-values dd { font-size: .92rem; }
@media (max-width: 720px) {
  .timing-values { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .summary-details.collapsed { display: none; }
  .summary-toggle { display: block; width: 100%; min-height: 36px; margin-top: .4rem; }
}
</style>
