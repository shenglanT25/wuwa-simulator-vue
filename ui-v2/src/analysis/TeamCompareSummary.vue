<script setup>
import { formatTeamCompareNumber } from './teamCompareView.js'

const props = defineProps({ summaries: { type: Array, default: () => [] }, selectedKey: { type: String, default: '' } })
const emit = defineEmits(['select'])
const number = value => formatTeamCompareNumber(value)
const signed = value => `${value > 0 ? '+' : ''}${formatTeamCompareNumber(value)}`
const bestVariant = (item, metric) => `#${item.best?.[metric]?.variantIndex ?? '—'}`
const bestTitle = (item, metric) => item.best?.[metric]?.config ?? ''
</script>

<template>
  <section class="team-compare-summary" aria-label="多轴对比队伍汇总">
    <h3>队伍汇总</h3>
    <p class="team-compare-note">当前实战总伤＝该队伍现有配置（未做变体）的实战总伤；最高值取该队伍全部变体；相对当前提升＝最高实战总伤 − 当前实战总伤。</p>
    <div class="team-compare-summary-scroll">
      <table class="team-compare-summary-table">
        <thead>
          <tr><th>队伍</th><th>来源</th><th>当前实战总伤</th><th>最高实战总伤</th><th>最高循环总伤</th><th>最高理想总伤</th><th>对应最佳变体（实战／循环／理想）</th><th>相对当前提升</th></tr>
        </thead>
        <tbody>
          <tr v-for="item in summaries" :key="item.teamKey" :data-team-compare-summary="item.teamKey" :class="{ selected: selectedKey === item.teamKey }"
            tabindex="0" @click="emit('select', item)" @keydown.enter="emit('select', item)">
            <th scope="row">{{ item.teamName }}</th>
            <td>{{ item.sourceLabel }}</td>
            <td>{{ number(item.currentPracticalDamage) }}</td>
            <td>{{ number(item.bestPracticalDamage) }}</td>
            <td>{{ number(item.bestLoopDamage) }}</td>
            <td>{{ number(item.bestIdealDamage) }}</td>
            <td>
              <span :title="bestTitle(item, 'practicalDamage')">实战 {{ bestVariant(item, 'practicalDamage') }}</span>
              <span :title="bestTitle(item, 'loopDamage')"> · 循环 {{ bestVariant(item, 'loopDamage') }}</span>
              <span :title="bestTitle(item, 'idealDamage')"> · 理想 {{ bestVariant(item, 'idealDamage') }}</span>
            </td>
            <td>{{ signed(item.improvement) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>