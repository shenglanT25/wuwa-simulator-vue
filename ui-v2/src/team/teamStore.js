import { computed, shallowRef } from 'vue'
import { echoFields, validateEchoLoadout } from './echoLoadout.js'
import { importAxisCard } from '../rotation/importAxisCard.js'
import { getCatalog, getPresetInput, getTeamAxis, getTeamView, simulateAxis } from '../engine/bridge.js'
import { clonePlain } from '../utils/clonePlain.js'
import { syncAxisStructure } from '../rotation/axisStructure.js'

export function createTeamStore(initialRules = null, initialSegmentOverrides = null) {
  let resourceRules = initialRules
  // 技能帧表的本地覆盖（parallel/skill-segments-frame-editor）：只在本地，按 `chr|code` 归档。
  // 它进 input 的 `skillSegmentOverrides` 字段 ⇒ 随方案/工作区/轴卡往返；引擎侧只深拷贝到 data 段表。
  let segmentOverrides = initialSegmentOverrides ? clonePlain(initialSegmentOverrides) : null
  function applyResourceRules(rules) {
    const previous = resourceRules
    resourceRules = rules
    if (update(() => current.value.input, true)) return true
    resourceRules = previous
    return false
  }
  /** 覆盖为空 ⇒ 不写键（旧输入逐位不变）；非空 ⇒ 每次都写当前这一份（换方案不会沿用旧覆盖）。 */
  function withSegmentOverrides(input) {
    const has = input !== null && typeof input === 'object' && Object.hasOwn(input, 'skillSegmentOverrides')
    if (segmentOverrides && Object.keys(segmentOverrides).length) {
      return { ...input, skillSegmentOverrides: clonePlain(segmentOverrides) }
    }
    if (!has) return input
    const { skillSegmentOverrides, ...rest } = input
    return rest
  }
  function applySkillSegmentOverrides(overrides) {
    const previous = segmentOverrides
    segmentOverrides = overrides == null ? null : clonePlain(overrides)
    // 帧表会影响成员视图（skills[].segments）与数值 ⇒ 必须重建 members，不能复用。
    if (update(() => current.value.input, false)) return true
    segmentOverrides = previous
    return false
  }
  const catalog = getCatalog()
  const current = shallowRef(null)
  const schemeVersion = shallowRef(0)
  const error = shallowRef('')
  const undoStack = shallowRef([])
  const redoStack = shallowRef([])
  const canUndo = computed(() => undoStack.value.length > 0)
  const canRedo = computed(() => redoStack.value.length > 0)
  const undoLabel = computed(() => undoStack.value.at(-1)?.label ?? '')
  const redoLabel = computed(() => redoStack.value.at(-1)?.label ?? '')

  function clearHistory() {
    undoStack.value = []
    redoStack.value = []
  }
  function record(before, label) {
    if (!before) return
    undoStack.value = [...undoStack.value, { input: clonePlain(before.input), label }].slice(-50)
    redoStack.value = []
  }
  function undo() {
    const entry = undoStack.value.at(-1)
    if (!entry) return false
    const before = current.value
    if (!update(() => clonePlain(entry.input), true)) return false
    undoStack.value = undoStack.value.slice(0, -1)
    redoStack.value = [...redoStack.value, { input: clonePlain(before.input), label: entry.label }]
    return true
  }
  function redo() {
    const entry = redoStack.value.at(-1)
    if (!entry) return false
    const before = current.value
    if (!update(() => clonePlain(entry.input), true)) return false
    redoStack.value = redoStack.value.slice(0, -1)
    undoStack.value = [...undoStack.value, { input: clonePlain(before.input), label: entry.label }].slice(-50)
    return true
  }

  // 配置、轴和结果一并提交，计算失败时保留上一次完整结果。
  function update(buildInput, reuseMembers = false) {
    try {
      const base = buildInput()
      const input = withSegmentOverrides(resourceRules === null ? base : { ...base, resourceRules })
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

  function replaceRows(rows, label = '编辑输出轴') {
    const before = current.value
    const next = syncAxisStructure(current.value?.input, rows)
    if (!update(() => ({ ...current.value.input, ...next }), true)) return false
    record(before, label)
    return true
  }

  function replaceAxis({ rows, axisTiming }, label = '编辑输出轴') {
    const before = current.value
    const next = syncAxisStructure({ ...current.value.input, axisTiming }, rows)
    if (!update(() => ({ ...current.value.input, ...next }), true)) return false
    record(before, label)
    return true
  }

  function applyCalculationSettings(settings) {
    return update(() => {
      const { target, critMode, axisInputs, conditions, monsters, monMode, ...input } = current.value.input
      // 单目标表单提交完整目标，清空或切换怪物时不沿用上一只的数值。
      // 其他调用仍保留未暴露的导入字段（例如已有血量）。
      const { level, defenseUp, dmgReduction, resist, ...otherTarget } = target ?? {}
      const nextTarget = { ...(settings?.replaceTarget ? {} : otherTarget), ...settings?.target }
      if (Object.keys(nextTarget).length) input.target = nextTarget
      // 多怪队列：非空数组装填队列；null/空数组 = 回单目标（parallel/multitarget）。
      if (settings?.monsters !== undefined && Array.isArray(settings.monsters) && settings.monsters.length) {
        input.monsters = settings.monsters
        input.monMode = settings.monMode === 1 ? 1 : 0
      }
      if (settings?.critMode !== undefined) input.critMode = settings.critMode
      if (settings?.axisInputs !== undefined) input.axisInputs = settings.axisInputs
      if (settings?.conditions !== undefined) input.conditions = settings.conditions
      return input
    }, true)
  }

  function applyAxisTiming(timing, label = '时间轴设置') {
    const before = current.value
    if (!update(() => ({ ...current.value.input, axisTiming: timing }), true)) return false
    record(before, label)
    return true
  }

  function selectPreset(id) {
    if (!update(() => getPresetInput(id))) return false
    schemeVersion.value++
    clearHistory()
    return true
  }

  function restoreInput(input) {
    // 方案/工作区/轴卡里带着帧表覆盖 ⇒ 采纳为本机覆盖（换设备可带走）；没带就保留本机这份。
    const previous = segmentOverrides
    if (input !== null && typeof input === 'object' && Object.hasOwn(input, 'skillSegmentOverrides')) {
      segmentOverrides = input.skillSegmentOverrides == null ? null : clonePlain(input.skillSegmentOverrides)
    }
    if (!update(() => input)) {
      segmentOverrides = previous
      return false
    }
    schemeVersion.value++
    clearHistory()
    return true
  }

  function importCard(text) {
    if (!update(() => importAxisCard(text, catalog))) return false
    schemeVersion.value++
    clearHistory()
    return true
  }

  function changeCharacter(slot, key) {
    const { input, members } = current.value
    if (members.some(member => member.key === key)) return
    const team = { ...input.team, ...Object.fromEntries(members.map(member => [member.slot, member.key])) }
    team[slot] = key
    const changed = update(() => {
      const next = { ...input, team }
      return { ...next, rows: getTeamAxis(next) }
    })
    if (changed) { schemeVersion.value++; clearHistory() }
  }

  function changeLoadout(key, field, value) {
    const { input } = current.value
    update(() => ({
      ...input,
      loadout: { ...input.loadout, [key]: { ...input.loadout?.[key], [field]: value } },
    }))
  }

  function applyEchoLoadout(key, draft) {
    return update(() => {
      const { input, members } = current.value
      const member = members.find(item => item.key === key)
      if (!member) throw new Error('该角色已不在队伍中')
      const patch = draft === null ? {} : validateEchoLoadout(draft, catalog.echo, member.echo)
      const loadout = { ...input.loadout }
      const config = { ...loadout[key] }
      if (draft === null) for (const field of echoFields) delete config[field]
      Object.assign(config, patch)
      if (Object.keys(config).length) loadout[key] = config
      else delete loadout[key]
      const next = { ...input }
      if (Object.keys(loadout).length) next.loadout = loadout
      else delete next.loadout
      return next
    })
  }

  if (!selectPreset(catalog.presets[0].id)) {
    // 初始帧表覆盖无法应用（例如本机存档与当前 data 的 hits 段数不一致）⇒ 丢弃覆盖重来，
    // 保证普通配装照常可用，并把原因留在 error 上（不静默吞掉）。
    segmentOverrides = null
    if (!update(() => getPresetInput(catalog.presets[0].id))) throw new Error(error.value)
    error.value = '本机技能帧表覆盖无法应用，已忽略（可在行检查器里恢复默认或重新导入）'
  }
  return { catalog, current, schemeVersion, error, applyResourceRules, applySkillSegmentOverrides, selectPreset, changeCharacter, changeLoadout,
    applyEchoLoadout, replaceRows, replaceAxis, importCard, restoreInput, applyCalculationSettings, applyAxisTiming,
    canUndo, canRedo, undoLabel, redoLabel, undo, redo, clearHistory }
}
