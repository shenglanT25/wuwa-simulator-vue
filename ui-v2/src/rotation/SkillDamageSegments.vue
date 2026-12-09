<script setup>
import { computed } from 'vue'
import { formatDamage } from '../format/damage.js'

const props = defineProps({ skill: Object, row: Object })
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 6 })

// 倍率只认技能库 hits；段伤害只认本行引擎账本的 segmentIndex，绝不按倍率或总伤反推。
const segments = computed(() => {
  const hits = Array.isArray(props.skill?.hits) ? props.skill.hits : []
  const damageBySegment = new Map()
  for (const hit of Array.isArray(props.row?.hits) ? props.row.hits : []) {
    if (Number.isInteger(hit?.segmentIndex) && Number.isFinite(hit?.dmg)) {
      damageBySegment.set(hit.segmentIndex, hit.dmg)
    }
  }
  const coop = new Set((Array.isArray(props.skill?.coopSegments) ? props.skill.coopSegments : []).map(Number))
  return hits.map((mult, index) => {
    const value = Number(mult)
    const hasDamage = damageBySegment.has(index)
    return {
      index,
      mult: Number.isFinite(value) ? value : null,
      coop: coop.has(index),
      hasDamage,
      damage: hasDamage ? damageBySegment.get(index) : null,
    }
  })
})

function formatNumber(value) {
  return Number.isFinite(value) ? format.format(value) : '—'
}
// 段伤害只显示整数（倍率仍是 format 的 6 位小数口径）。
function damageNumber(value) {
  return Number.isFinite(value) ? formatDamage(value) : '—'
}
</script>

<template>
  <section v-if="segments.length" class="skill-damage-segments" aria-label="技能分段倍率／伤害">
    <h3>技能分段倍率／伤害</h3>
    <div class="seg-damage-table-wrap">
      <table class="seg-damage-table">
        <thead>
          <tr><th>段号</th><th>段倍率</th><th>协同标记</th><th>段伤害</th></tr>
        </thead>
        <tbody>
          <tr v-for="segment in segments" :key="segment.index" :data-seg-mult-row="''"
            :data-seg-damage-row="segment.hasDamage ? '' : undefined">
            <td>段{{ segment.index + 1 }}</td>
            <td><span class="seg-mult-label">段{{ segment.index + 1 }}倍率</span> {{ formatNumber(segment.mult) }}%</td>
            <td>{{ segment.coop ? '协同' : '—' }}</td>
            <td v-if="segment.hasDamage">段{{ segment.index + 1 }}伤害 {{ damageNumber(segment.damage) }}</td>
            <td v-else class="seg-aggregate">当前聚合结算</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="seg-damage-mobile-cards" data-seg-mobile-cards>
      <article v-for="segment in segments" :key="segment.index" class="seg-damage-mobile-card"
        :data-seg-mobile-step="segment.index">
        <header>
          <strong>段{{ segment.index + 1 }}</strong>
          <span v-if="segment.coop" class="seg-coop">协同</span>
        </header>
        <dl>
          <div>
            <dt>段{{ segment.index + 1 }}倍率</dt>
            <dd data-seg-mult>{{ formatNumber(segment.mult) }}%</dd>
          </div>
          <div>
            <dt>协同标记</dt>
            <dd data-seg-coop>{{ segment.coop ? '协同' : '—' }}</dd>
          </div>
          <div>
            <dt>段伤害</dt>
            <dd v-if="segment.hasDamage" data-seg-mobile-damage>段{{ segment.index + 1 }}伤害 {{ damageNumber(segment.damage) }}</dd>
            <dd v-else class="seg-aggregate" data-seg-aggregate>当前聚合结算</dd>
          </div>
        </dl>
      </article>
    </div>
  </section>
</template>

<style scoped>
.skill-damage-segments { margin-block: .65rem; padding: .65rem .75rem; background: var(--surface); border-radius: .4rem; }
.skill-damage-segments h3 { margin-block: 0 .4rem; font-size: .95rem; }
.seg-damage-table-wrap { overflow-x: auto; }
.seg-damage-table { width: 100%; min-width: 34rem; border-collapse: collapse; font-size: .82rem; }
.seg-damage-table th, .seg-damage-table td { padding: .35rem .45rem; border: 1px solid var(--line); text-align: start; vertical-align: top; }
.seg-damage-table th { white-space: nowrap; }
.seg-mult-label { color: var(--muted); }
.seg-aggregate { color: var(--muted); }
.seg-damage-mobile-cards { display: none; }
.seg-damage-mobile-card { min-width: 0; padding: .55rem; border: 1px solid var(--line); border-radius: .35rem; background: var(--background); }
.seg-damage-mobile-card header { display: flex; align-items: baseline; justify-content: space-between; gap: .5rem; }
.seg-damage-mobile-card dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .4rem; margin: .45rem 0 0; }
.seg-damage-mobile-card dl div { min-width: 0; }
.seg-damage-mobile-card dt { color: var(--muted); font-size: .75rem; }
.seg-damage-mobile-card dd { margin: .15rem 0 0; overflow-wrap: anywhere; }
.seg-coop { color: var(--accent); font-size: .78rem; }
@media (max-width: 720px) {
  .seg-damage-table-wrap { display: none; }
  .seg-damage-mobile-cards { display: grid; gap: .5rem; }
}
</style>
