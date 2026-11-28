import { ref, shallowRef, watch } from 'vue'
import { encodePlan, planName, readJson, readPlan, readWorkspace, storageKey } from './planFile.js'

export function createPlanStore(team, getStorage = () => globalThis.localStorage, remote = null) {
  const plans = shallowRef([])
  const active = ref(null)
  const source = ref(null)
  const status = ref('')
  let storage
  let switching = false

  function snapshot() {
    return { input: team.current.value.input, source: source.value }
  }

  function encode() {
    return JSON.stringify({ version: 1, active: active.value, plans: plans.value, draft: snapshot() })
  }

  function applySaved(saved) {
    if (!team.restoreInput(saved.draft.input)) return false
    plans.value = saved.plans
    active.value = saved.active
    source.value = saved.draft.source
    return true
  }

  function writeLocal(text) {
    if (!storage) return false
    try {
      storage.setItem(storageKey, text)
      return true
    } catch {
      status.value = '本地保存失败，可导出 JSON 备份'
      return false
    }
  }

  function persist() {
    const text = encode()
    const local = writeLocal(text)
    if (!remote) {
      if (local) status.value = '已保存到本地'
      return
    }
    remote.save(text).then(() => {
      status.value = local ? '已保存到本地与局域网存档' : '已同步到局域网存档'
    }).catch(() => {
      if (local) status.value = '已保存到本地 · 局域网存档未同步'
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
    writeLocal(encode())
    status.value = message
    team.error.value = ''
    return true
  }

  function connectRemote() {
    remote.load().then(saved => {
      if (saved.data) {
        adopt(readWorkspace(saved.data), '已连接局域网存档')
      } else {
        // 服务端还没有存档：把当前工作区作为初始版本上传。
        remote.save(encode()).then(() => { status.value = '已上传当前工作区' }).catch(() => {})
      }
      remote.watch(() => {
        remote.load().then(next => {
          if (!next.data) return
          adopt(readWorkspace(next.data), '已载入另一端的编辑')
        }).catch(() => { status.value = '局域网存档读取失败，保留当前编辑' })
      })
    }).catch(() => {
      status.value = '局域网存档不可用，使用本地保存'
    })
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
    // 保留损坏的原始存档，当前会话仍可通过文件保存方案。
    storage = undefined
  }

  function remember(name) {
    plans.value = [...plans.value.filter(plan => plan.name !== name), { name, ...snapshot() }]
  }

  watch(team.current, () => {
    if (switching) return
    if (active.value !== null) remember(active.value)
    persist()
  }, { flush: 'sync' })

  if (remote) connectRemote()

  function switchTo(action, name, origin) {
    switching = true
    try {
      if (!action()) return false
      active.value = name
      source.value = origin
      if (name !== null) remember(name)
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

  function saveAs(value) {
    const name = freeName(planName(value))
    active.value = name
    remember(name)
    team.error.value = ''
    persist()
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
    return plan && switchTo(() => team.restoreInput(plan.input), name, plan.source)
  }

  function importFile(text, filename) {
    const data = readJson(text)
    if (data?.schema === 'ww-baseline/1') return switchTo(() => team.importCard(text), null, filename)
    const plan = readPlan(data)
    // 同名文件作为副本导入，现有方案保留原值。
    let name = plan.name
    for (let i = 2; plans.value.some(plan => plan.name === name); i++) {
      const suffix = ` (${i})`
      name = plan.name.slice(0, 60 - suffix.length) + suffix
    }
    return switchTo(() => team.restoreInput(plan.input), name, plan.source)
  }

  return {
    plans, active, source, status, saveAs, rename, open, importFile,
    selectPreset: id => switchTo(() => team.selectPreset(id), null, null),
    exportFile: () => encodePlan(active.value ?? '当前方案', snapshot()),
  }
}
