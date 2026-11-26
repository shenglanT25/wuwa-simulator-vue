import { ref, shallowRef, watch } from 'vue'
import { encodePlan, planName, readJson, readPlan, readWorkspace, storageKey } from './planFile.js'

export function createPlanStore(team, getStorage = () => globalThis.localStorage) {
  const plans = shallowRef([])
  const active = ref(null)
  const source = ref(null)
  const status = ref('')
  let storage
  let switching = false

  function snapshot() {
    return { input: team.current.value.input, source: source.value }
  }

  function persist() {
    if (!storage) return
    try {
      storage.setItem(storageKey, JSON.stringify({ version: 1, active: active.value, plans: plans.value, draft: snapshot() }))
      status.value = '已保存到本地'
    } catch {
      status.value = '本地保存失败，可导出 JSON 备份'
    }
  }

  try {
    storage = getStorage()
    if (!storage) throw new Error('不可用')
    const raw = storage.getItem(storageKey)
    if (raw !== null) {
      const saved = readWorkspace(raw)
      if (!team.restoreInput(saved.draft.input)) throw new Error(team.error.value)
      plans.value = saved.plans
      active.value = saved.active
      source.value = saved.draft.source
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
