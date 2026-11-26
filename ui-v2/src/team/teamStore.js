import { shallowRef } from 'vue'
import { importAxisCard } from '../rotation/importAxisCard.js'
import { getCatalog, getPresetInput, getTeamAxis, getTeamView, simulateAxis } from '../engine/bridge.js'

export function createTeamStore() {
  const catalog = getCatalog()
  const current = shallowRef(null)
  const error = shallowRef('')

  // 配置、轴和结果一并提交，计算失败时保留上一次完整结果。
  function update(buildInput, reuseMembers = false) {
    try {
      const input = buildInput()
      const members = reuseMembers ? current.value.members : getTeamView(input)
      const result = simulateAxis(input)
      current.value = { input, members, result }
      error.value = ''
      return true
    } catch (cause) {
      error.value = cause.message
      return false
    }
  }

  function replaceRows(rows) {
    return update(() => ({ ...current.value.input, rows }), true)
  }

  function selectPreset(id) {
    return update(() => getPresetInput(id))
  }

  function restoreInput(input) {
    return update(() => input)
  }

  function importCard(text) {
    return update(() => importAxisCard(text, catalog))
  }

  function changeCharacter(slot, key) {
    const { input, members } = current.value
    if (members.some(member => member.key === key)) return
    const team = { ...input.team, ...Object.fromEntries(members.map(member => [member.slot, member.key])) }
    team[slot] = key
    update(() => {
      const next = { ...input, team }
      return { ...next, rows: getTeamAxis(next) }
    })
  }

  function changeLoadout(key, field, value) {
    const { input } = current.value
    update(() => ({
      ...input,
      loadout: { ...input.loadout, [key]: { ...input.loadout?.[key], [field]: value } },
    }))
  }

  selectPreset(catalog.presets[0].id)
  return { catalog, current, error, selectPreset, changeCharacter, changeLoadout, replaceRows, importCard, restoreInput }
}
