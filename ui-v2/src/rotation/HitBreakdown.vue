<script setup>
import { computed } from 'vue'
import BuffStatus from './BuffStatus.vue'
import HitStateDetails from './HitStateDetails.vue'

const props = defineProps({ hit: Object, title: String, showShaoguang: { type: Boolean, default: true },
  explicitMissing: { type: Boolean, default: false } })
const resources = computed(() => Boolean(props.hit?.shg?.length || props.hit?.shgSpend || props.hit?.blaze
  || Number.isFinite(props.hit?.hg?.v)))
</script>

<template>
  <section class="breakdown-hit">
    <h3>{{ title }}</h3>
    <slot />
    <dl v-if="hit.factors?.length" class="breakdown-factors">
      <div v-for="factor in hit.factors" :key="factor.key"><dt>{{ factor.label }}<small class="factor-key">{{ factor.key }}</small></dt><dd>{{ factor.value.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) }}</dd></div>
    </dl>
    <p v-else>原版未记录这次命中的乘区明细。</p>
    <h4>本次命中 Buff 状态</h4>
    <ul v-if="hit.buffs?.length">
      <li v-for="(buff, i) in hit.buffs" :key="i">{{ buff || hit.buffIds?.[i] }} <BuffStatus :status="hit.buffTrace?.find(b => b.id === hit.buffIds[i])?.status" /><BuffStatus v-if="hit.effectBuffIds?.includes(hit.buffIds[i])" status="skill" effect /></li>
    </ul>
    <p v-else>无</p>
    <HitStateDetails :hit="hit" :show-shaoguang="showShaoguang" :explicit-missing="explicitMissing && !resources" />
  </section>
</template>

<style scoped>
.breakdown-hit { padding: .75rem; margin-block: .65rem; background: var(--surface); overflow-wrap: anywhere; }
.breakdown-factors { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem; }
.breakdown-factors dd { font-size: 1rem; font-variant-numeric: tabular-nums; }
.factor-key { margin-inline-start: .3rem; font-size: .7rem; color: var(--muted); }
h4 { margin-block: .5rem .2rem; }
ul { margin-block: 0; padding-inline-start: 1.3rem; }
</style>