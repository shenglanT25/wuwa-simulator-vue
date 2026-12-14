import { ref, shallowRef, watch } from 'vue'
import { encodePlan, normalizePlanSnapshot, planName, planNote, readJson, readPlan, readWorkspace, storageKey } from './planFile.js'
import { clonePlain } from '../utils/clonePlain.js'

export function createPlanStore(team, getStorage = () => globalThis.localStorage, remote = null) {
  const plans = shallowRef([])
  const active = ref(null)
  const activePreset = ref(null)
  const source = ref(null)
  const status = ref('')
  // saveState 只描述本地存档：saved 已落盘、dirty 有改动未落盘、saving 正在写、failed 写入失败。
  const saveState = ref('saved')
  const savedAt = ref(null)
  const lastError = ref('')
  const syncState = ref(remote ? 'connecting' : 'local')
  let storage
  let switching = false

  function snapshot() {
    return { input: team.current.value.input, source: source.value }
  }

  function visiblePresets() {
    return team.catalog?.presets ?? []
  }

  function visiblePreset(id) {
    return id ? visiblePresets().find(item => item.id === id) ?? null : null
  }

  function planRecord(plan) {
    const note = planNote(plan.note ?? '')
    return { name: plan.name, ...(note ? { note } : {}), ...normalizePlanSnapshot(plan) }
  }

  function encode() {
    const draft = normalizePlanSnapshot(snapshot())
    const savedPlans = plans.value.map(planRecord)
    return JSON.stringify({ version: 1, active: active.value, activePreset: activePreset.value, plans: savedPlans, draft })
  }

  function applySaved(saved) {
    if (!team.restoreInput(saved.draft.input)) return false
    plans.value = saved.plans.map(plan => ({ ...plan, note: plan.note ?? '' }))
    active.value = saved.active
    activePreset.value = saved.active === null && visiblePreset(saved.activePreset) ? saved.activePreset : null
    source.value = saved.draft.source
    return true
  }

  function writeLocal(text) {
    if (!storage) return { ok: false, error: '浏览器未提供本地存储，本次改动没有落盘' }
    try {
      storage.setItem(storageKey, text)
      return { ok: true }
    } catch (cause) {
      return { ok: false, error: `本地存储写入失败（${cause?.name ?? '未知错误'}），可导出 JSON 备份` }
    }
  }

  function markSaved() {
    savedAt.value = Date.now()
    saveState.value = 'saved'
    lastError.value = ''
  }

  function persist(text = encode(), remoteOnLocalFailure = true) {
    const local = writeLocal(text)
    if (local.ok) markSaved()
    else {
      saveState.value = 'failed'
      lastError.value = local.error
    }
    if (!remote) {
      if (local.ok) status.value = '已保存到本地'
      else status.value = local.error
      return
    }
    // 新建空白方案使用预写：本地失败时不能把未采用的空白状态上传到远端。
    if (!local.ok && !remoteOnLocalFailure) return
    // 连不上服务端时拒绝上传，避免用本地旧档覆盖另一端的方案。
    if (remote.connection === 'offline') {
      syncState.value = 'offline'
      status.value = local.ok ? '已保存到本地 · 局域网存档未连接，暂停上传' : local.error
      return
    }
    saveState.value = local.ok ? 'saving' : 'failed'
    remote.save(text).then(() => {
      syncState.value = 'online'
      if (local.ok) {
        markSaved()
        status.value = '已保存到本地与局域网存档'
      } else {
        status.value = '已同步到局域网存档 · 本地未落盘，建议导出 JSON'
      }
    }).catch(cause => {
      if (cause?.status === 409) {
        syncState.value = 'conflict'
        lastError.value = '另一端已更新，本次保存未覆盖'
        status.value = '局域网存档有更新，本机改动未上传（可导出备份后再载入另一端）'
        if (local.ok) savedAt.value = Date.now()
        return
      }
      syncState.value = 'offline'
      lastError.value = cause?.message ?? '局域网存档未同步'
      status.value = local.ok ? '已保存到本地 · 局域网存档未同步' : local.error
    })
  }

  // 手动保存：立即写本地，并在连接可用时立刻上传。
  function saveNow() {
    const text = encode()
    const local = writeLocal(text)
    if (local.ok) markSaved()
    else {
      saveState.value = 'failed'
      lastError.value = local.error
    }
    if (!remote || remote.connection === 'offline') {
      syncState.value = remote ? 'offline' : 'local'
      status.value = local.ok
        ? (remote ? '已保存到本地 · 局域网存档未连接' : '已保存到本地')
        : local.error
      return Promise.resolve(local.ok)
    }
    saveState.value = local.ok ? 'saving' : 'failed'
    return remote.pushNow(text).then(() => {
      syncState.value = 'online'
      if (local.ok) {
        markSaved()
        status.value = '已保存到本地与局域网存档'
      }
      return true
    }).catch(cause => {
      if (cause?.status === 409) {
        syncState.value = 'conflict'
        lastError.value = '另一端已更新，本次保存未覆盖'
        status.value = '局域网存档有更新，本机改动未上传'
      } else {
        syncState.value = 'offline'
        lastError.value = cause?.message ?? '局域网存档未同步'
        status.value = local.ok ? '已保存到本地 · 局域网存档未同步' : local.error
      }
      return false
    })
  }

  // 载入另一端的存档：只刷新本地副本，不回推远端，避免两端互相覆盖形成回环。
  function adopt(saved, message) {
    switching = true
    try {
      if (!applySaved(saved)) return false
    } finally {
      switching = false
    }
    const local = writeLocal(encode())
    if (local.ok) markSaved()
    status.value = message
    team.error.value = ''
    return true
  }

  function connectRemote({ adoptRemote = true } = {}) {
    syncState.value = 'connecting'
    remote.load().then(saved => {
      syncState.value = 'online'
      if (saved.data) {
        // 只有明确读到服务端存档时才接管；读不到一律不动本地，更不上传。
        if (adoptRemote) adopt(readWorkspace(saved.data), '已连接局域网存档')
      } else {
        remote.save(encode()).then(() => { status.value = '已上传当前工作区' }).catch(() => { syncState.value = 'offline' })
      }
      remote.stop()
      remote.watch(() => {
        remote.load().then(next => {
          if (!next.data) return
          adopt(readWorkspace(next.data), '已载入另一端的编辑')
        }).catch(() => {
          syncState.value = 'offline'
          status.value = '局域网存档读取失败，保留当前编辑'
        })
      })
    }).catch(cause => {
      syncState.value = 'offline'
      lastError.value = cause?.message ?? '局域网存档不可用'
      status.value = '局域网存档不可用，使用本地保存'
    })
  }

  function retryRemote() {
    if (!remote) return
    connectRemote()
  }

  try {
    storage = getStorage()
    if (!storage) throw new Error('不可用')
    const raw = storage.getItem(storageKey)
    if (raw !== null) {
      const saved = readWorkspace(raw)
      if (!applySaved(saved)) throw new Error(team.error.value)
      status.value = '已恢复上次工作区'
    }
  } catch {
    status.value = '无法恢复本地工作区，可导入或导出 JSON'
    team.error.value = ''
    saveState.value = 'failed'
    lastError.value = '本地存档不可用，本次改动不会自动落盘'
    // 保留损坏的原始存档，当前会话仍可通过文件保存方案。
    storage = undefined
  }
  if (active.value === null && activePreset.value === null) {
    const pid = team.current.value?.input?.presetId
    if (visiblePreset(pid)) activePreset.value = pid
  }

  function remember(name, note) {
    const existing = plans.value.find(plan => plan.name === name)
    const cleanNote = note === undefined ? (existing?.note ?? '') : planNote(note)
    plans.value = [...plans.value.filter(plan => plan.name !== name), { name, note: cleanNote, ...snapshot() }]
  }

  watch(team.current, () => {
    if (switching) return
    if (active.value !== null) remember(active.value)
    persist()
  }, { flush: 'sync' })

  if (remote) connectRemote()

  function switchTo(action, name, origin, presetId = null, note) {
    switching = true
    try {
      if (!action()) return false
      active.value = name
      activePreset.value = name === null ? presetId : null
      source.value = origin
      if (name !== null) remember(name, note)
      persist()
      return true
    } finally {
      switching = false
    }
  }

  function freeName(name) {
    if (plans.value.some(plan => plan.name === name)) throw new Error('方案名已存在，请使用其他名称')
    return name
  }

  function saveAs(value, note = '') {
    const name = freeName(planName(value))
    const cleanNote = planNote(note)
    active.value = name
    activePreset.value = null
    remember(name, cleanNote)
    team.error.value = ''
    persist()
  }

  function setNote(value) {
    if (active.value === null) return false
    const note = planNote(value)
    plans.value = plans.value.map(plan => plan.name === active.value ? { ...plan, note } : plan)
    persist()
    return true
  }

  function rename(value) {
    if (active.value === null) return
    const name = planName(value)
    if (name === active.value) return
    freeName(name)
    plans.value = plans.value.map(plan => plan.name === active.value ? { ...plan, name } : plan)
    active.value = name
    team.error.value = ''
    persist()
  }

  function open(name) {
    const plan = plans.value.find(plan => plan.name === name)
    return Boolean(plan && switchTo(() => team.restoreInput(plan.input), name, plan.source, null, plan.note ?? ''))
  }

  function newBlank() {
    // 草稿先按既有另存机制留一份可恢复副本；已激活方案只保存原方案。空白方案本身不记住。
    const previousActive = active.value
    const previousPlans = plans.value
    if (active.value === null) {
      let name = '草稿备份'
      for (let index = 2; plans.value.some(plan => plan.name === name); index++) name = `草稿备份 ${index}`
      saveAs(name)
    } else {
      persist()
    }
    if (saveState.value === 'failed') {
      active.value = previousActive
      plans.value = previousPlans
      throw new Error(lastError.value || '当前草稿保存失败，未新建空白方案')
    }
    const input = clonePlain(team.current.value.input)
    const settings = { ...input }
    delete settings.rows
    // 兼容历史扁平/嵌套时间别名，确保空白方案不会从旧输入继承任何时间轴设置。
    for (const key of ['axisTiming', 'timing', 'axisTimer', 'practicalDuration', 'windowDuration', 'countdownDuration',
      'practical', 'practicalStart', 'windowStart', 'startup', 'opening', '启动段', 'startupStart', 'startupFrom',
      'openingStart', 'startupEnd', 'startupTo', 'openingEnd', 'loop', 'cycle', '循环段', 'loopStart', 'loopFrom',
      'loopEnd', 'loopTo', 'copies', 'loopCopies', 'count', 'gap', 'loopGap', 'loopSegments', 'mode', 'direction', 'timerMode']) delete settings[key]
    const blankInput = { ...settings, rows: [] }
    const previousText = encode()
    const blankText = JSON.stringify({ version: 1, active: null, activePreset: null,
      plans: plans.value.map(planRecord),
      draft: { input: blankInput, source: null } })
    // 空白草稿也必须先成功落盘再切换；本地写入失败时不改当前轴，也不上传未采用的空白状态。
    persist(blankText, false)
    if (saveState.value === 'failed') throw new Error(lastError.value || '空白方案保存失败，未新建空白方案')
    switching = true
    try {
      if (!team.restoreInput(blankInput)) {
        persist(previousText, false)
        return false
      }
      active.value = null
      activePreset.value = null
      source.value = null
      return true
    } finally {
      switching = false
    }
  }

  function importFile(text, filename) {
    const data = readJson(text)
    if (data?.schema === 'ww-baseline/1') return Boolean(switchTo(() => team.importCard(text), null, filename))
    const plan = readPlan(data)
    // 同名文件作为副本导入，现有方案保留原值。
    let name = plan.name
    for (let i = 2; plans.value.some(plan => plan.name === name); i++) {
      const suffix = ` (${i})`
      name = plan.name.slice(0, 60 - suffix.length) + suffix
    }
    return Boolean(switchTo(() => team.restoreInput(plan.input), name, plan.source, null, plan.note ?? ''))
  }

  function exportAxis() {
    if (active.value !== null) {
      const plan = plans.value.find(item => item.name === active.value)
      return { name: active.value, note: plan?.note ?? '' }
    }
    const preset = visiblePreset(activePreset.value)
    if (preset) return { name: preset.name, note: preset.note ?? '' }
    return { name: '当前方案', note: '' }
  }

  return {
    plans, active, activePreset, source, status, saveState, savedAt, lastError, syncState, saveNow, retryRemote,
    saveAs, setNote, rename, open, newBlank, importFile,
    selectPreset: id => Boolean(switchTo(() => team.selectPreset(id), null, null, id)),
    exportFile: () => {
      const axis = exportAxis()
      return encodePlan(axis.name, snapshot(), axis.note)
    },
  }
}