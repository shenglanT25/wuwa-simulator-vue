<script setup>
import { computed, ref, watch } from 'vue'
import AnalysisBuffDetails from './AnalysisBuffDetails.vue'
import AnalysisEvents from './AnalysisEvents.vue'
import HitBreakdown from '../rotation/HitBreakdown.vue'
import { selectHitFactors } from '../rotation/rowBreakdown.js'
import { selectResourceChanges } from '../rotation/resourceFlow.js'
import { buffContributionText } from '../rotation/buffEvidenceText.js'
import { analysisKindLabel } from './analysisLedger.js'
import { formatDamage, formatTime } from './axisAnalysis.js'

const props = defineProps({ item: Object, ledger: Object, buffs: Object, snapshot: Object, names: Map, zoneLabels: Object, editable: Boolean })
const emit = defineEmits(['select', 'edit'])
const time = value => Number.isFinite(value) ? `${formatTime(value)} 秒` : '未记录'
const missingStepText = item => item?.kind === 'effect' && String(item?.attribution?.kind || '').startsWith('dot')
  ? '持续效应（无单一触发步骤）' : '未记录'
const damage = value => Number.isFinite(value) ? formatDamage(value) : '未记录'
const amount = value => Number.isFinite(value) ? value.toFixed(1) : '未记录'
const step = computed(() => props.ledger.stepsByRow.get(props.item?.rowIndex))
const hit = computed(() => props.item?.hit ? { ...props.item.hit, factors: selectHitFactors(props.item.hit) } : null)
const evidence = computed(() => props.buffs.hitEvidence.get(props.item?.key) ?? [])
const unlinked = computed(() => (props.buffs.readsByBuff.get(props.item?.buffId) ?? []).filter(read => !read.instance))
const resources = computed(() => step.value ? selectResourceChanges(props.snapshot.result.resourceStateLedger,
  { rowIndex: step.value.rowIndex, names: props.names }) : [])
const windows = computed(() => props.item?.kind === 'step' ? props.buffs.windows.filter(item => item.sourceRow === step.value) : [])
const showAllBuffs = ref(false)
watch(() => props.item?.key, () => { showAllBuffs.value = false })
const visibleBuffs = computed(() => showAllBuffs.value ? evidence.value : evidence.value.filter(item => item.status === 'covered'))
function edit(event) {
  if (step.value) emit('edit', { rowIndex: step.value.rowIndex, hitIndex: props.item.hitIndex, source: event.currentTarget })
}
</script>

<template>
  <aside class="analysis-details" aria-label="选中记录详情" :data-analysis-selection="item?.key">
    <template v-if="!item">
      <h3>记录详情</h3>
      <p class="analysis-empty">选择一个轴步、伤害点或 Buff 窗口查看详情。</p>
    </template>
    <template v-else-if="item.items">
      <h3>{{ item.kind === 'second' ? `${item.second} 秒段` : `同刻记录 · ${time(item.t)}` }}</h3>
      <p v-if="item.kind === 'second'">区间内伤害 {{ damage(item.damage) }} · {{ item.items.length }} 条记录</p>
      <AnalysisEvents :records="item.items" label="所选时点的记录" @select="emit('select', $event)" />
    </template>
    <template v-else-if="item.window">
      <h3>{{ item.name }}</h3>
      <AnalysisBuffDetails :item="item" :unlinked="unlinked" :zone-labels="zoneLabels" @select="emit('select', $event)" />
    </template>
    <template v-else>
      <p class="analysis-detail-meta">{{ analysisKindLabel[item.kind] }} · {{ time(item.t) }}<template v-if="step"> · 第 {{ step.rowIndex + 1 }} 步</template></p>
      <h3>{{ item.actorName }} · {{ item.name }}</h3>
      <p v-if="item.summary">{{ item.summary }}</p>
      <dl class="analysis-detail-fields">
        <div><dt>{{ item.kind === 'step' ? '本步直伤' : '本笔伤害' }}</dt><dd>{{ damage(item.damage) }}</dd></div>
        <div v-if="hit"><dt>伤害类型 / 属性</dt><dd>{{ item.type }} · {{ item.element }}</dd></div>
        <div v-if="item.kind !== 'step'"><dt>来源步骤</dt><dd><button v-if="step" type="button" class="analysis-text-button" @click="emit('select', step)">第 {{ step.rowIndex + 1 }} 步 · {{ step.name }} · {{ time(step.t) }}</button><template v-else>{{ missingStepText(item) }}</template></dd></div>
        <div v-if="item.attribution"><dt>归属</dt><dd>{{ item.attributionLabel }}</dd></div>
        <div v-if="item.triggerName && item.triggerName !== item.actorName"><dt>本次结算触发</dt><dd>{{ item.triggerName }}</dd></div>
        <div v-if="item.effect"><dt>效应层数 / 跳数</dt><dd>{{ item.effect.stacks ?? '未记录' }} / {{ item.effect.ticks ?? '未记录' }}</dd></div>
      </dl>
      <button v-if="editable && step" type="button" class="analysis-edit-step" @click="edit">去编辑该步</button>
      <HitBreakdown v-if="hit" :hit="hit" title="命中结算" :zone-labels="zoneLabels">
        <template #buffs>
          <label v-if="evidence.length" class="analysis-check"><input v-model="showAllBuffs" type="checkbox" /> 显示未吃到与待确认</label>
          <p v-if="!visibleBuffs.length" class="analysis-empty">{{ evidence.length ? '这次没有记录到 Buff 的实际读取。' : '本笔没有 Buff 证据。' }}</p>
          <ul v-else class="analysis-detail-list">
            <li v-for="entry in visibleBuffs" :key="entry.id">
              <b>{{ entry.name }}</b>
              <small :data-evidence="entry.status">{{ entry.separateEffect && !entry.contribution ? '本行动独立效应吃到' : entry.label }}</small>
              <small v-if="entry.contribution">{{ buffContributionText(entry.contribution, zoneLabels) }}</small>
              <small v-if="entry.reason && !entry.separateEffect">{{ entry.reason }}</small>
            </li>
          </ul>
        </template>
      </HitBreakdown>
      <section v-if="step" aria-label="来源步骤资源变化">
        <h4>{{ item.kind === 'step' ? '本步资源变化' : '来源步骤资源变化' }}</h4>
        <ul v-if="resources.length" class="analysis-detail-list"><li v-for="(change, index) in resources" :key="index">
          {{ change.actorName }} · {{ change.label }} <small>{{ amount(change.before) }} → {{ amount(change.after) }}（{{ change.delta > 0 ? '+' : '' }}{{ amount(change.delta) }}）</small>
        </li></ul>
        <p v-else class="analysis-empty">{{ snapshot.result.resourceStateLedger?.some(record => record.rowIndex === step.rowIndex) ? '该步没有记录到资源增减。' : '该步的资源变化未记录。' }}</p>
      </section>
      <details v-if="item.related?.length" open>
        <summary>本步关联明细 · {{ item.related.length }} 条</summary>
        <AnalysisEvents :records="item.related" label="本步关联明细" @select="emit('select', $event)" />
      </details>
      <details v-if="windows.length">
        <summary>本步触发的 Buff · {{ windows.length }} 条</summary>
        <ul class="analysis-detail-list"><li v-for="window in windows" :key="window.key"><button type="button" class="analysis-text-button" @click="emit('select', { ...window, kind: 'window', t: window.triggerAt ?? window.start })">{{ time(window.start) }} · {{ window.name }}</button></li></ul>
      </details>
    </template>
  </aside>
</template>
