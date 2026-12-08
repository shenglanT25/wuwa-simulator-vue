import { computed, ref } from 'vue'
import { defaultTeamCompareConfig } from './teamCompare.js'
import { TEAM_MATRIX_CHAINS } from './teamMatrixConfig.js'
import { clonePlain } from '../utils/clonePlain.js'

// 多轴对比的逐队配置状态：取消选择保留配置，重新选择继续编辑。
export function useTeamCompareConfigs() {
  const configsByTeam = ref({})
  const configTeamKey = ref('')
  const currentConfig = computed(() => configsByTeam.value[configTeamKey.value] ?? defaultTeamCompareConfig())

  function ensureTeamConfig(key) {
    if (!configsByTeam.value[key]) configsByTeam.value[key] = defaultTeamCompareConfig()
  }
  function syncConfigTeam(selectedKeys) {
    if (!selectedKeys.includes(configTeamKey.value)) configTeamKey.value = selectedKeys[0] ?? ''
    if (configTeamKey.value) ensureTeamConfig(configTeamKey.value)
  }
  function resetConfig() {
    configsByTeam.value[configTeamKey.value] = clonePlain(defaultTeamCompareConfig())
  }
  function resetAllConfigs(selectedKeys) {
    configsByTeam.value = Object.fromEntries(selectedKeys.map(key => [key, defaultTeamCompareConfig()]))
  }
  function copyCurrentConfig(selectedKeys) {
    const source = clonePlain(currentConfig.value)
    configsByTeam.value = Object.fromEntries(selectedKeys.map(key => [key, clonePlain(source)]))
  }
  function updateConfig(update) {
    const config = configsByTeam.value[configTeamKey.value]
    if (config) configsByTeam.value[configTeamKey.value] = update(config)
  }
  function toggleFixed(attr) {
    updateConfig(config => {
      const fixed = { ...config.fixed }
      if (fixed[attr.id] !== undefined) delete fixed[attr.id]
      else fixed[attr.id] = attr.current
      return { ...config, fixed,
        chainValues: attr.type === 'chain' ? { ...config.chainValues, [attr.id]: [...TEAM_MATRIX_CHAINS] } : config.chainValues }
    })
  }
  function setFixed(id, value) {
    updateConfig(config => ({ ...config, fixed: { ...config.fixed, [id]: value } }))
  }
  function toggleChain(attr, value) {
    updateConfig(config => {
      const current = config.chainValues[attr.id] ?? TEAM_MATRIX_CHAINS
      const next = current.includes(value) ? current.filter(item => item !== value) : [...current, value].sort((left, right) => left - right)
      return next.length ? { ...config, chainValues: { ...config.chainValues, [attr.id]: next } } : config
    })
  }

  return { configsByTeam, configTeamKey, currentConfig, ensureTeamConfig, syncConfigTeam,
    resetConfig, resetAllConfigs, copyCurrentConfig, toggleFixed, setFixed, toggleChain }
}
