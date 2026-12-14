<script setup>
import { computed } from 'vue'
import { selectTimingSummary } from '../rotation/axisTiming.js'
import { formatDamage, formatTime } from './axisAnalysis.js'

const props = defineProps({ snapshot: { type: Object, required: true }, catalog: Object })
const timing = computed(() => selectTimingSummary(props.snapshot.result, props.snapshot.input))
const result = computed(() => props.snapshot.result)
const target = computed(() => {
  const input = props.snapshot.input
  const nameOf = value => props.catalog?.monsters?.find(item => String(item.monId) === String(value))?.name
  if (input.monsters?.length) return `${input.monsters.length} 个目标 · ${input.monsters.map(item => nameOf(item.monId) || item.name || '自建目标').join(' / ')}`
  return nameOf(input.target?.monId) || input.target?.name || (input.target?.monId === null ? '自建目标' : '默认目标')
})
const crit = computed(() => (props.snapshot.input.critMode ?? props.catalog?.critModeDefault) === 'crit' ? '必暴击' : '期望值')
const valueOf = value => Number.isFinite(value) ? formatDamage(value) : '—'
const windowText = (start, end) => Number.isFinite(start) && Number.isFinite(end) ? `${formatTime(start)}–${formatTime(end)} 秒` : '未配置'
</script>

<template>
  <section class="analysis-overview" aria-label="整轴总览">
    <div class="analysis-context">
      <p v-for="member in snapshot.members" :key="member.key"><b>{{ member.name }}</b> {{ member.chain }} 链 · {{ member.weaponName || '武器未记录' }} {{ snapshot.input.loadout?.[member.key]?.weapon === 0 || snapshot.input.loadout?.[member.name]?.weapon === 0 ? '引擎 0 阶' : `${member.weapon} 阶` }}</p>
    </div>
    <p class="analysis-assumptions">{{ target }} · {{ crit }} · 实战窗口 {{ windowText(timing.practicalStart, timing.practicalEnd) }}</p>
    <dl class="analysis-kpis">
      <div><dt>整轴总伤</dt><dd data-analysis-total>{{ valueOf(result.total) }}</dd></div>
      <div><dt>理想 DPS</dt><dd>{{ valueOf(timing.idealDps) }}</dd></div>
      <div><dt>直伤</dt><dd>{{ valueOf(result.direct) }}</dd></div>
      <div><dt>效应伤害</dt><dd>{{ valueOf(result.effect) }}</dd></div>
      <div><dt>结算时长</dt><dd>{{ Number.isFinite(timing.duration) ? `${formatTime(timing.duration)} 秒` : '—' }}</dd></div>
      <div><dt>轴步 / 命中</dt><dd>{{ result.rows.length }} / {{ result.hits.length }}</dd></div>
    </dl>
    <details class="analysis-timing">
      <summary>实战、启动与循环读数</summary>
      <dl class="analysis-timing-items">
        <div><dt>实战伤害 / DPS</dt><dd>{{ valueOf(timing.practicalDamage) }} / {{ valueOf(timing.practicalDps) }}</dd></div>
        <div><dt>超时伤害</dt><dd>{{ valueOf(timing.overtimeDamage) }}</dd></div>
        <div><dt>启动段伤害</dt><dd>{{ timing.startupStart == null ? '未配置' : valueOf(timing.startupDamage) }}</dd></div>
        <div><dt>循环段伤害 / DPS</dt><dd>{{ timing.loopFallback ? '未配置' : `${valueOf(timing.loopDamage)} / ${valueOf(timing.loopDps)}` }}</dd></div>
      </dl>
    </details>
  </section>
</template>
