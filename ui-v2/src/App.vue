<script setup>
import { computed } from 'vue'
import TopSummaryBar from './layout/TopSummaryBar.vue'
import MobileNavDrawer from './layout/MobileNavDrawer.vue'
import TeamPanel from './team/TeamPanel.vue'
import { createTeamStore } from './team/teamStore.js'
import { selectDamageRows, selectPresetOptions } from './engine/selectors.js'
import './styles/layout.css'

const { catalog, current, error, changeCharacter, changeLoadout, selectPreset } = createTeamStore()
const options = selectPresetOptions(catalog)
const rows = computed(() => current.value ? selectDamageRows(current.value.result) : [])
const names = new Map(catalog.characters.map(({ key, name }) => [key, name]))
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
</script>

<template>
  <div class="app-shell">
    <header class="app-heading">
      <h1>鸣潮伤害模拟器</h1>
      <label>配队方案
        <select :value="current?.input.team ? '' : current?.input.presetId" @change="selectPreset($event.target.value)">
          <option value="" disabled>自定义队伍</option>
          <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
    </header>
    <p v-if="error" role="alert" class="app-error">{{ error }}</p>
    <div v-if="current" class="app-grid">
      <TeamPanel :members="current.members" :catalog="catalog" @character="changeCharacter" @loadout="changeLoadout" />
      <main>
        <TopSummaryBar :result="current.result" :members="current.members" />
        <MobileNavDrawer :members="current.members" :catalog="catalog" @character="changeCharacter" @loadout="changeLoadout" />
        <section class="axis-panel" aria-label="输出轴">
          <p class="axis-totals">直伤 {{ format.format(current.result.direct) }} · 效应 {{ format.format(current.result.effect) }}</p>
          <table>
            <caption>输出轴</caption>
            <thead><tr><th>秒</th><th>角色</th><th>技能</th><th>命中</th><th>直伤</th></tr></thead>
            <tbody>
              <tr v-for="row in rows" :key="row.rowIndex">
                <td>{{ row.t }}</td><td>{{ names.get(row.chr) ?? row.chr }}</td><td>{{ row.skill }}</td>
                <td>{{ row.hitCount }}</td><td>{{ format.format(row.direct) }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </main>
    </div>
  </div>
</template>
