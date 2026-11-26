<script setup>
import { computed, ref } from 'vue'
import RotationView from './rotation/RotationView.vue'
import AxisAnalysis from './analysis/AxisAnalysis.vue'
import QuickAxisBar from './rotation/QuickAxisBar.vue'
import { createRotationStore } from './rotation/rotationStore.js'
import TopSummaryBar from './layout/TopSummaryBar.vue'
import MobileNavDrawer from './layout/MobileNavDrawer.vue'
import TeamPanel from './team/TeamPanel.vue'
import CalculationSettings from './calculation/CalculationSettings.vue'
import { createTeamStore } from './team/teamStore.js'
import { selectPresetOptions } from './engine/selectors.js'
import PlanControls from './plans/PlanControls.vue'
import { createPlanStore } from './plans/planStore.js'
import './styles/layout.css'

const team = createTeamStore()
const { catalog, current, error, changeCharacter, changeLoadout } = team
const workspace = createPlanStore(team)
const rotation = createRotationStore(team)
const { rows, appendSkill } = rotation
const rotationView = ref(null)
const lastAdded = ref(null)
const latest = computed(() => {
  const row = rows.value.find(row => row.key === lastAdded.value)
  if (!row) return null
  const member = current.value?.members.find(member => member.key === row.chr || member.name === row.chr)
  const name = member?.skills.find(skill => skill.id === row.skill)?.name || row.skill
  return { label: `已追加第 ${row.rowIndex + 1} 步 · ${name} · ${row.t} 秒` }
})
function append(chr, skill) {
  if (appendSkill(chr, skill)) lastAdded.value = rows.value.at(-1).key
}
function applyEcho(key, draft) {
  return team.applyEchoLoadout(key, draft) ? '' : error.value
}
const options = selectPresetOptions(catalog)
const names = new Map(catalog.characters.map(({ key, name }) => [key, name]))
</script>

<template>
  <div class="app-shell">
    <header class="app-heading">
      <h1>鸣潮伤害模拟器</h1>
      <PlanControls :workspace="workspace" :options="options" @error="error = $event" />
    </header>
    <p v-if="error" role="alert" class="app-error">{{ error }}</p>
    <div v-if="current" class="app-grid">
      <TeamPanel :members="current.members" :catalog="catalog" :apply-echo="applyEcho" @character="changeCharacter" @loadout="changeLoadout">
        <CalculationSettings :snapshot="current" :catalog="catalog" @apply="team.applyCalculationSettings" />
      </TeamPanel>
      <main>
        <TopSummaryBar :result="current.result" :members="current.members" />
        <AxisAnalysis :result="current.result" :members="current.members" :names="names"
          @inspect="event => rotationView?.inspectHit(event.rowIndex, event.hitIndex)" />
        <MobileNavDrawer :members="current.members" :catalog="catalog" @character="changeCharacter" @loadout="changeLoadout" />
        <RotationView ref="rotationView" :rows="rows" :names="names" :result="current.result" :members="current.members" :rotation="rotation" />
      </main>
    </div>
    <QuickAxisBar v-if="current" :members="current.members" :latest="latest" @append="append"
      @locate="rotationView?.focusRow(lastAdded)" />
  </div>
</template>
