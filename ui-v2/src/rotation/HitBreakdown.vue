<script setup>
import { computed } from 'vue'
import BuffStatus from './BuffStatus.vue'
import HitStateDetails from './HitStateDetails.vue'
import SegmentHitMeta from './SegmentHitMeta.vue'
import RowBuffCatalog from './RowBuffCatalog.vue'
import { formatDamage } from '../format/damage.js'
import { buffDisplayName } from './buffDisplayText.js'
import { buffContributionText } from './buffEvidenceText.js'

const props = defineProps({ hit: Object, title: String, showShaoguang: { type: Boolean, default: true },
  explicitMissing: { type: Boolean, default: false },
  zoneLabels: { type: Object, default: () => ({}) },
  // 段模式伤害汇总（parallel/skill-segments-frame-editor）：只挂在**动作起点行**上渲染一次，
  // 旧聚合模式调用方不传 ⇒ 原显示一字不动。
  segmentSummary: { type: Object, default: null },
  buffGroups: { type: Object, default: () => ({}) }, buffStates: { type: Object, default: () => ({}) },
  buffWindows: { type: Array, default: () => [] }, members: { type: Array, default: () => [] }, names: { type: Map, default: () => new Map() } })
const emit = defineEmits(['buffStateChange', 'locateRow', 'editLoadout'])
const resources = computed(() => Boolean(props.hit?.shg?.length || props.hit?.shgSpend || props.hit?.blaze
  || Number.isFinite(props.hit?.hg?.v)))
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const showSegmentSummary = computed(() => Boolean(props.segmentSummary?.parts?.length && props.hit?.segAction))
</script>

<template>
  <section class="breakdown-hit">
    <h3>{{ title }}</h3>
    <SegmentHitMeta :hit="hit" />
    <p v-if="showSegmentSummary" class="segment-damage-summary" data-seg-damage-summary>
      段伤害：<template v-for="(part, index) in segmentSummary.parts" :key="part.index"><span v-if="index" aria-hidden="true"> + </span><span data-seg-damage-part>{{ part.label }} {{ formatDamage(part.dmg) }}</span></template>
      <span aria-hidden="true"> = </span><strong data-seg-damage-total>本行总直伤 {{ formatDamage(segmentSummary.direct) }}</strong>
    </p>
    <slot />
    <dl v-if="hit.factors?.length" class="breakdown-factors">
      <div v-for="factor in hit.factors" :key="factor.key"><dt>{{ factor.label }}</dt><dd>{{ factor.value.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) }}</dd></div>
    </dl>
    <p v-else>原版未记录这次命中的乘区明细。</p>
    <h4>本次命中 Buff 状态</h4>
    <slot name="buffs">
    <RowBuffCatalog v-if="Object.keys(buffGroups).length" :groups="buffGroups" :states="buffStates"
      :zone-labels="zoneLabels" :names="names" :members="members" :hits="[hit]" :buff-windows="buffWindows"
      @change="states => emit('buffStateChange', states)" @locate-row="rowIndex => emit('locateRow', rowIndex)"
      @edit-loadout="owner => emit('editLoadout', owner)" />
    <ul v-else-if="hit.buffs?.length">
      <li v-for="(buff, i) in hit.buffs" :key="i">{{ buffDisplayName(buff || hit.buffs?.[i], zoneLabels) }}
        <BuffStatus :status="hit.buffTrace?.find(b => b.id === hit.buffIds?.[i])?.status" />
        <BuffStatus v-if="hit.effectBuffIds?.includes(hit.buffIds?.[i])" status="skill" effect />
        <small v-if="!hit.buffTrace?.some(b => b.id === hit.buffIds?.[i]) && !hit.effectBuffIds?.includes(hit.buffIds?.[i])">逐击覆盖：无法确认</small>
        <small v-if="hit.buffTrace?.find(b => b.id === hit.buffIds?.[i])?.exclusionReason">{{ hit.buffTrace.find(b => b.id === hit.buffIds?.[i]).exclusionReason }}</small>
        <small v-if="buffContributionText(hit.buffTrace?.find(b => b.id === hit.buffIds?.[i])?.contribution, zoneLabels)">乘区贡献：{{ buffContributionText(hit.buffTrace?.find(b => b.id === hit.buffIds?.[i])?.contribution, zoneLabels) }}</small>
      </li>
    </ul>
    <p v-else>无</p>
    </slot>
    <HitStateDetails :hit="hit" :show-shaoguang="showShaoguang" :explicit-missing="explicitMissing && !resources" />
  </section>
</template>

<style scoped>
.breakdown-hit { padding: .75rem; margin-block: .65rem; background: var(--surface); overflow-wrap: anywhere; }
.breakdown-factors { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem; }
.breakdown-factors dd { font-size: 1rem; font-variant-numeric: tabular-nums; }
.segment-damage-summary { margin: .35rem 0 0; font-size: .85rem; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.segment-damage-summary strong { font-weight: 600; }
h4 { margin-block: .5rem .2rem; }
ul { margin-block: 0; padding-inline-start: 1.3rem; }
</style>