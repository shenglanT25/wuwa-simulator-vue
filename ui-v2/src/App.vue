<script setup>
import RotationView from './rotation/RotationView.vue'
import { createRotationStore } from './rotation/rotationStore.js'
import TopSummaryBar from './layout/TopSummaryBar.vue'
import MobileNavDrawer from './layout/MobileNavDrawer.vue'
import TeamPanel from './team/TeamPanel.vue'
import { createTeamStore } from './team/teamStore.js'
import { selectPresetOptions } from './engine/selectors.js'
import './styles/layout.css'

const team = createTeamStore()
const { catalog, current, error, changeCharacter, changeLoadout, selectPreset } = team
const { rows, edit } = createRotationStore(team)
const options = selectPresetOptions(catalog)
const names = new Map(catalog.characters.map(({ key, name }) => [key, name]))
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
        <RotationView :rows="rows" :names="names" :result="current.result" @edit="edit" />
      </main>
    </div>
  </div>
</template>
