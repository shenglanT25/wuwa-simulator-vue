<script setup>
import { computed, ref } from 'vue'
import RotationView from './rotation/RotationView.vue'
import QuickAxisBar from './rotation/QuickAxisBar.vue'
import { createRotationStore } from './rotation/rotationStore.js'
import TopSummaryBar from './layout/TopSummaryBar.vue'
import MobileNavDrawer from './layout/MobileNavDrawer.vue'
import TeamPanel from './team/TeamPanel.vue'
import { createTeamStore } from './team/teamStore.js'
import { selectPresetOptions } from './engine/selectors.js'
import './styles/layout.css'

const team = createTeamStore()
const { catalog, current, error, changeCharacter, changeLoadout, selectPreset, importCard } = team
const importedFile = ref('')
const importing = ref(false)

async function loadCard(event) {
  const picker = event.currentTarget
  const file = picker.files[0]
  if (!file) return
  picker.value = ''
  importing.value = true
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('轴卡文件不能超过 2 MiB')
    if (importCard(await file.text())) importedFile.value = file.name
  } catch (cause) {
    error.value = `无法读取轴卡：${cause.message}`
  } finally {
    importing.value = false
  }
}

function changePreset(id) {
  selectPreset(id)
  if (!error.value) importedFile.value = ''
}
const { rows, edit, appendSkill } = createRotationStore(team)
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
const options = selectPresetOptions(catalog)
const names = new Map(catalog.characters.map(({ key, name }) => [key, name]))
</script>

<template>
  <div class="app-shell">
    <header class="app-heading">
      <h1>鸣潮伤害模拟器</h1>
      <div class="heading-controls">
        <label>配队方案
          <select :value="current?.input.team ? '' : current?.input.presetId" :disabled="importing" @change="changePreset($event.target.value)">
            <option value="" disabled>自定义队伍</option>
            <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </label>
        <input ref="cardPicker" type="file" accept=".json,application/json" hidden @change="loadCard">
        <button type="button" :disabled="importing" @click="$refs.cardPicker.click()">导入轴卡</button>
      </div>
    </header>
    <p v-if="importedFile" class="import-status" role="status">已载入 {{ importedFile }}</p>
    <p v-if="error" role="alert" class="app-error">{{ error }}</p>
    <div v-if="current" class="app-grid">
      <TeamPanel :members="current.members" :catalog="catalog" @character="changeCharacter" @loadout="changeLoadout" />
      <main>
        <TopSummaryBar :result="current.result" :members="current.members" />
        <MobileNavDrawer :members="current.members" :catalog="catalog" @character="changeCharacter" @loadout="changeLoadout" />
        <RotationView :rows="rows" :names="names" :result="current.result" @edit="edit" />
      </main>
    </div>
    <QuickAxisBar v-if="current" :members="current.members" :latest="latest" @append="append" />
  </div>
</template>
