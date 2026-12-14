<script setup>
import { computed } from 'vue'
import { formatSeconds } from './skillSegments.js'
import { formatDamage } from '../format/damage.js'

const props = defineProps({ hit: Object })
const isSegment = computed(() => Number.isInteger(props.hit?.segmentIndex))
const segmentText = computed(() => {
  const total = Number.isInteger(props.hit?.castSegs) ? props.hit.castSegs : '—'
  return `第 ${props.hit.segmentIndex + 1}/${total} 段 · t=${formatSeconds(props.hit.hitT ?? props.hit.t)}s`
})
// 逐段标签：本段自己的伤害（旧聚合模式没有 segmentIndex ⇒ 整个组件照旧不渲染）。
const damageText = computed(() => {
  const value = Number(props.hit?.dmg)
  return Number.isFinite(value) ? formatDamage(value) : '—'
})
</script>

<template>
  <section v-if="hit.segAction || isSegment" class="segment-hit-meta" data-segment-hit-meta aria-label="技能段账本标记">
    <div class="segment-hit-tags">
      <span v-if="hit.segAction" class="segment-tag is-action" data-seg-action>动作起点（0 伤）</span>
      <span v-else class="segment-tag" data-segment-index>{{ segmentText }}</span>
      <span v-if="isSegment" class="segment-tag is-damage" data-seg-dmg>本段伤害 {{ damageText }}</span>
      <span v-if="hit.coop" class="segment-tag is-coop" data-seg-coop>协同段</span>
      <span v-if="hit.segEmpty" class="segment-tag is-early" data-seg-empty>一段都没打（0 伤）</span>
      <template v-else>
        <span v-if="hit.subsetSegs > 0" class="segment-tag" data-seg-subset>只打了 {{ hit.castSegs - hit.subsetSegs }}/{{ hit.castSegs }} 段</span>
        <span v-if="hit.endedEarly" class="segment-tag is-early" data-seg-early>被打断（{{ hit.plannedEndFrame ?? '—' }}/{{ hit.actualEndFrame ?? '—' }}）</span>
      </template>
    </div>
    <p v-if="hit.segAction" class="segment-source">资源 / Buff / 偏谐在此拍一次（技能效应挂在首段落地那一拍）</p>
    <p v-else-if="hit.segFirst" class="segment-source">本段附加技能效应（整技能只此一段）并结算命中</p>
    <p v-else class="segment-source">只结算命中与扣血</p>
  </section>
</template>

<style scoped>
.segment-hit-meta { margin-block: .45rem; padding: .4rem .5rem; border: 1px solid var(--line); border-radius: .35rem; background: var(--background); }
.segment-hit-tags { display: flex; flex-wrap: wrap; gap: .25rem .4rem; }
.segment-tag { padding-inline: .35rem; border: 1px solid var(--line); border-radius: .25rem; font-size: .78rem; }
.segment-tag.is-action { border-color: var(--accent); }
.segment-tag.is-coop { color: var(--accent); }
.segment-tag.is-damage { font-variant-numeric: tabular-nums; }
.segment-tag.is-early { color: var(--danger, #ff9e95); }
.segment-source { margin: .3rem 0 0; font-size: .78rem; color: var(--muted); }
</style>
