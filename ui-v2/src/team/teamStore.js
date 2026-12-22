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
  function record(before, label, reuseMembers = true) {
    if (!before) return
    undoStack.value = [...undoStack.value, { input: clonePlain(before.input), label, reuseMembers }].slice(-50)
    redoStack.value = []
  }
  function undo() {
    const entry = undoStack.value.at(-1)
    if (!entry) return false
    const before = current.value
    if (!update(() => clonePlain(entry.input), entry.reuseMembers !== false)) return false
    undoStack.value = undoStack.value.slice(0, -1)
    redoStack.value = [...redoStack.value, {
      input: clonePlain(before.input), label: entry.label, reuseMembers: entry.reuseMembers,
    }]
    return true
  }
  function redo() {
    const entry = redoStack.value.at(-1)
    if (!entry) return false
    const before = current.value
    if (!update(() => clonePlain(entry.input), entry.reuseMembers !== false)) return false
    redoStack.value = redoStack.value.slice(0, -1)
    undoStack.value = [...undoStack.value, {
      input: clonePlain(before.input), label: entry.label, reuseMembers: entry.reuseMembers,
    }].slice(-50)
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

  function applyCalculationSettings(settings, label = '修改计算口径') {
    const before = current.value
    if (!update(() => {
      const input = { ...current.value.input }
      const has = key => settings != null && settings[key] !== undefined
      // 只有明确提交目标（或显式恢复默认）才动目标；局部提交必须逐位保留原目标。
      if (has('target') || settings?.replaceTarget === true) {
        const { level, defenseUp, dmgReduction, resist, ...otherTarget } = input.target ?? {}
        const nextTarget = { ...(settings?.replaceTarget === true ? {} : otherTarget), ...settings?.target }
        if (Object.keys(nextTarget).length) input.target = nextTarget
        else delete input.target
      }
      // 多怪队列：没传 = 原样保留；传 null/空数组 = 回单目标。
      if (has('monsters')) {
        if (Array.isArray(settings.monsters) && settings.monsters.length) {
          input.monsters = settings.monsters
          input.monMode = settings.monMode === 1 ? 1 : 0
        } else {
          delete input.monsters
          delete input.monMode
        }
      }
      if (has('critMode')) input.critMode = settings.critMode
      // 统一资源模型运行时（实验）：显式用户选择，随 input 进方案/工作区。
      // ★ B5c：构建期默认已改 1 ⇒ 显式关闭**不能再删键**（删键 = 跟随默认 = 开启，用户关不掉）。
      //   关闭落成显式 0：引擎按 0 走 legacy（逐位等于旧路径），且 0 能随方案/工作区/JSON 往返保存。
      //   输入本来就没有这个键的旧方案保持逐位不变（没有显式选择 = 跟随构建期默认）。
      if (has('resourceModelRuntime')) {
        if (settings.resourceModelRuntime === 1 || settings.resourceModelRuntime === true) input.resourceModelRuntime = 1
        else input.resourceModelRuntime = 0
      }
      if (has('axisInputs')) input.axisInputs = settings.axisInputs
      if (has('conditions')) input.conditions = settings.conditions
      return input
    }, true)) return false
    record(before, label)
    return true
  }

  function applyAxisTiming(timing, label = '时间轴设置') {
    const before = current.value
    if (!update(() => ({ ...current.value.input, axisTiming: timing }), true)) return false
    record(before, label)
    return true
  }

  function selectPreset(id) {
    const next = getPresetInput(id)
    const previous = segmentOverrides
    if (next !== null && typeof next === 'object' && Object.hasOwn(next, 'skillSegmentOverrides')) {
      segmentOverrides = next.skillSegmentOverrides == null ? null : clonePlain(next.skillSegmentOverrides)
    }
    if (!update(() => next)) {
      segmentOverrides = previous
      return false
    }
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
    const before = current.value
    const { input } = before
    if (!update(() => ({
      ...input,
      loadout: { ...input.loadout, [key]: { ...input.loadout?.[key], [field]: value } },
    }))) return false
    record(before, '修改配装', false)
    return true
  }

  function applyEchoLoadout(key, draft) {
    const before = current.value
    if (!update(() => {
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
    })) return false
    record(before, '修改配装', false)
    return true
  }

  function applyFullEchoLoadout(key, config) {
    const before = current.value
    if (!update(() => {
      const { input, members } = current.value
      const member = members.find(item => item.key === key)
      if (!member) throw new Error('该角色已不在队伍中')
      if (!config || !Array.isArray(config.slots)) throw new Error('完整配装缺少声骸槽')
      const patch = validateEchoLoadout(config, catalog.echo, member.echo)
      const loadout = { ...input.loadout }
      const nextConfig = { ...loadout[key] }
      for (const field of ['set', 'weaponName', 'weapon', 'first4c', 'chain', 'mode']) {
        if (config[field] !== undefined && config[field] !== null && config[field] !== '') nextConfig[field] = config[field]
      }
      Object.assign(nextConfig, patch)
      loadout[key] = nextConfig
      return { ...input, loadout }
    })) return false
    record(before, '导入完整配装', false)
    return true
  }

  const initialPresetId = catalog.defaultPresetId || catalog.presets[0]?.id
  if (!initialPresetId || !selectPreset(initialPresetId)) {
    // 初始帧表覆盖无法应用（例如本机存档与当前 data 的 hits 段数不一致）⇒ 丢弃覆盖重来，
    // 保证普通配装照常可用，并把原因留在 error 上（不静默吞掉）。
    segmentOverrides = null
    if (!initialPresetId || !update(() => getPresetInput(initialPresetId))) throw new Error(error.value)
    error.value = '本机技能帧表覆盖无法应用，已忽略（可在行检查器里恢复默认或重新导入）'
  }
  return { catalog, current, schemeVersion, error, applyResourceRules, applySkillSegmentOverrides, selectPreset, changeCharacter, changeLoadout,
    applyEchoLoadout, applyFullEchoLoadout, replaceRows, replaceAxis, importCard, restoreInput, applyCalculationSettings, applyAxisTiming,
    canUndo, canRedo, undoLabel, redoLabel, undo, redo, clearHistory }
}
