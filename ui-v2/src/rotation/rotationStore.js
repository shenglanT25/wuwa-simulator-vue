import { computed } from 'vue'
import { selectDamageRows } from '../engine/selectors.js'
import { getAxisInspection, getRowSettings, parseRowOverrides } from '../engine/bridge.js'
import { mergeResourceDraft, parsedResourceFields, resourceDraft } from './resourceDraft.js'
import { normalizeEventRow } from './axisEvent.js'
import { withRowBadgeFields } from './axisRowBadges.js'
import { copySegmentRows, sortRowsByTime } from './rotationSegments.js'
import { copyLoopAtomically, deleteManyRows, editRow } from './axisRowActions.js'
import { deleteCopySegment, deleteOpenStepRange } from './axisStructure.js'
import { isSkillAvailable, modeAtTime, nextRowTime, skillsForMode } from './modeTimeline.js'
import { countMovedRows } from './axisOrder.js'
import { normalizeSegPlan, normalizeSwitchPolicy, segmentCountOf } from './skillSegmentPlan.js'

const enterSkill = '进战'
const freshRow = (t, chr, skill) => ({ t, chr, skill, mult: null, times: 1, res: 0 })

export function createRotationStore({ current, replaceRows, replaceAxis, error }) {
  const keys = new WeakMap()
  let sortMoved = 0
  let nextKey = 0

  function keyOf(row) {
    if (!keys.has(row)) keys.set(row, ++nextKey)
    return keys.get(row)
  }

  const rows = computed(() => {
    const state = current.value
    if (!state) return []
    const fieldsByActor = new Map(state.members.flatMap(member => [[member.key, member.axisFields], [member.name, member.axisFields]]))
    const activeSeedRows = new Set(Object.values(state.result.axisInitial ?? {}).map(initial => initial.rowIndex))
    return selectDamageRows(state.result, state.input.rows).map((row, index) => {
      const source = state.input.rows[index]
      return { ...withRowBadgeFields(row, source, activeSeedRows.has(index) ? fieldsByActor.get(source.chr) : []), key: keyOf(source) }
    })
  })
  const edit = (action, key) => editRow(current.value?.input.rows ?? [], action, key, keys, keyOf, replaceRows)
  const deleteMany = rowKeys => deleteManyRows(current.value?.input.rows ?? [], rowKeys, keyOf, replaceRows)
  const deleteStepRange = (start, end) => {
    const result = deleteOpenStepRange(current.value?.input, start, end)
    if (!result.ok) return fail(result.error)
    return replaceRows(result.rows, result.label)
  }
  const deleteSegment = segmentIndex => {
    const result = deleteCopySegment(current.value?.input, segmentIndex)
    if (!result.ok) return fail(result.error)
    return replaceAxis(result, result.label)
  }
  function appendSkill(chr, skill) {
    const state = current.value
    const member = state?.members.find(member => member.key === chr)
    if (!member?.skills.some(entry => entry.id === skill)) return false
    const source = state.input.rows
    // 沿用原版新增动作的半秒间隔，空轴从零秒开始。
    const t = nextRowTime(source)
    const mode = modeAtTime(member, source, t)
    if (!isSkillAvailable(member, mode, skill)) return fail(`当前模态「${mode}」不能施放该技能`)
    // 导入轴沿用同一角色原有的键，避免动态 Buff 标识因别名变化。
    const actor = source.findLast(row => row.chr === chr || row.chr === member.name)?.chr ?? chr
    return replaceRows([...source, { t, chr: actor, skill, mult: null, times: 1, res: 0 }], `追加第 ${source.length + 1} 步`)
  }
  function appendEvent(draft) {
    const state = current.value
    let row
    try { row = normalizeEventRow(draft) } catch (cause) { fail(cause.message); return null }
    const member = state?.members.find(member => [member.key, member.name].includes(row.chr))
    if (!member) { fail('请选择队伍中的角色'); return null }
    const actor = state.input.rows.findLast(item => [member.key, member.name].includes(item.chr))?.chr ?? member.key
    row = { ...row, chr: actor }
    if (!replaceRows(sortRowsByTime([...state.input.rows, row]), `追加第 ${state.input.rows.length + 1} 步`)) return null
    return keyOf(row)
  }
  function insertEventBefore(key, draft) {
    const state = current.value
    const index = state?.input.rows.findIndex(row => keyOf(row) === key) ?? -1
    if (!state || index < 0) { fail('未找到当前行'); return null }
    let row
    try { row = normalizeEventRow(draft) } catch (cause) { fail(cause.message); return null }
    const member = state.members.find(item => [item.key, item.name].includes(row.chr))
    if (!member) { fail('请选择队伍中的角色'); return null }
    const actor = state.input.rows.findLast(item => [item.key, item.name].includes(item.chr))?.chr ?? member.key
    row = { ...row, chr: actor, t: Math.max(0, Number(row.t) || 0) }
    const next = [...state.input.rows]
    next.splice(index, 0, row)
    if (!replaceRows(next, `在第 ${index + 1} 步前插入事件`)) return null
    return keyOf(row)
  }
  function updateEvent(key, draft) {
    const { input, members } = current.value
    const index = input.rows.findIndex(row => keyOf(row) === key)
    if (index < 0 || !input.rows[index].event) return fail('未找到事件行')
    let row
    try { row = normalizeEventRow(draft) } catch (cause) { return fail(cause.message) }
    const member = members.find(member => [member.key, member.name].includes(row.chr))
    if (!member) return fail('请选择队伍中的角色')
    row = { ...row, chr: input.rows.find(item => [member.key, member.name].includes(item.chr))?.chr ?? member.key }
    keys.set(row, key)
    return replaceRows(input.rows.map((item, i) => i === index ? row : item), `修改第 ${index + 1} 步`)
  }
  function fail(message) {
    error.value = message
    return false
  }
  function updateRow(key, field, value) {
    const { input, members } = current.value
    const index = input.rows.findIndex(row => keyOf(row) === key)
    if (index < 0) return false
    const row = input.rows[index]
    let updated
    if (field === 't') {
      if (!Number.isFinite(value) || value < 0) return fail('时间须为非负数字')
      updated = { ...row, t: value }
    } else if (field === 'chr') {
      const member = members.find(member => [member.key, member.name].includes(value))
      if (!member) return fail('请选择队伍中的角色')
      if (!row.event && !member.skills.length) return fail('该角色没有可用技能')
      if (row.chr === member.key || row.chr === member.name) return true
      const actor = input.rows.findLast(r => [member.key, member.name].includes(r.chr))?.chr ?? member.key
      if (row.event) updated = { ...row, chr: actor }
      else {
        const available = skillsForMode(member, modeAtTime(member, input.rows, row.t))
        if (!available.length) return fail('当前模态没有可用技能')
        updated = { ...row, chr: actor, skill: row.skill === enterSkill ? enterSkill : available[0].id }
      }
      // 资源名按角色私有声明；换角色后旧覆盖不再有效，不能留在方案里静默复活。
      delete updated.resourceStateOverrides
    } else if (field === 'skill') {
      if (row.event) return fail('事件行没有技能')
      const member = members.find(member => [member.key, member.name].includes(row.chr))
      if (value !== enterSkill && !member?.skills.some(skill => skill.id === value)) return fail('请选择该角色的技能')
      if (value === row.skill) return true
      const mode = modeAtTime(member, input.rows, row.t)
      if (value !== enterSkill && !isSkillAvailable(member, mode, value)) return fail(`当前模态「${mode}」不能施放该技能`)
      updated = { ...row, skill: value }
    } else if (field === 'segPlan' || field === 'switchPolicy') {
      if (row.event || row.skill === enterSkill) return fail('该行无法编辑技能段计划')
      const member = members.find(item => [item.key, item.name].includes(row.chr))
      const skill = member?.skills.find(item => item.id === row.skill)
      const normalized = field === 'segPlan'
        ? normalizeSegPlan(value, segmentCountOf(skill))
        : normalizeSwitchPolicy(value)
      updated = { ...row }
      if (normalized === undefined) delete updated[field]
      else updated[field] = normalized
    } else if (row.event && ['event', 'mode', 'target', 'hpAfter', 'note'].includes(field)) {
      try { updated = normalizeEventRow({ ...row, [field]: value }) } catch (cause) { return fail(cause.message) }
    } else return false
    keys.set(updated, key)
    return replaceRows(input.rows.map((row, i) => i === index ? updated : row), `修改第 ${index + 1} 步`)
  }
  function inspectSettings(index) {
    const { input, result } = current.value
    const row = input.rows[index]
    if (!row || row.skill === enterSkill || row.event) return null
    return { row, settings: getRowSettings(input, index, result) }
  }
  function applyOverrides(key, draft, resourceScope) {
    const state = current.value
    const input = state?.input
    const index = input?.rows.findIndex(row => keyOf(row) === key) ?? -1
    if (index < 0 || input.rows[index].skill === enterSkill || input.rows[index].event) return { error: '此行无法编辑覆盖项' }
    if (!Object.keys(draft).length) return { count: 0 }
    const source = input.rows[index]
    const member = state.members.find(member => member.key === source.chr || member.name === source.chr)
    const actors = new Set([source.chr, member?.key, member?.name])
    let count = 0
    try {
      const rows = input.rows.map((row, i) => {
        if (i !== index && (resourceScope !== 'skill' || row.skill !== source.skill || !actors.has(row.chr))) return row
        const parsed = parseRowOverrides(input, i, resourceScope ? mergeResourceDraft(row, draft) : draft)
        const updated = resourceScope ? { ...row, ...parsedResourceFields(parsed, draft) } : parsed
        keys.set(updated, keyOf(row))
        count++
        return updated
      })
      const label = resourceScope === 'skill' ? `应用第 ${index + 1} 步资源到同技能` : `修改第 ${index + 1} 步设置`
      return replaceRows(rows, label) ? { count } : { error: error.value }
    } catch (cause) {
      return { error: cause.message }
    }
  }
  function applyRowOverrides(key, draft) {
    return applyOverrides(key, draft).error ?? ''
  }
  function saveRowResources(key, draft, sameSkill) {
    return applyOverrides(key, resourceDraft(draft), sameSkill ? 'skill' : 'row')
  }

  function insertAfter(key, marker = false) {
    const { input, members } = current.value
    const index = key == null ? input.rows.length - 1 : input.rows.findIndex(row => keyOf(row) === key)
    if (key != null && index < 0) return null
    const previous = input.rows[index]
    const chr = previous?.chr ?? members[0]?.key
    if (!chr) return null
    const member = members.find(member => [member.key, member.name].includes(chr))
    const t = previous ? Number((previous.t + 0.5).toFixed(2)) : 0
    const available = skillsForMode(member, modeAtTime(member, input.rows, t))
    const skill = marker ? enterSkill : previous?.skill !== enterSkill && available.some(item => item.id === previous.skill)
      ? previous.skill : available[0]?.id
    if (!skill) return null
    const row = freshRow(t, chr, skill)
    const next = [...input.rows]
    next.splice(index + 1, 0, row)
    return replaceRows(next, `插入第 ${index + 2} 步`) ? keyOf(row) : null
  }
  function sortByTime() {
    // ECMAScript 稳定排序，同刻动作保留当前顺序；位置变化只用于展示层轻提示。
    const before = current.value.input.rows
    const next = sortRowsByTime(before)
    const moved = countMovedRows(before, next)
    if (!replaceRows(next, moved ? '按时间排序' : '按时间排序（无变化）')) { sortMoved = 0; return false }
    sortMoved = moved
    return true
  }
  function copySegment(from, to, count, gap) {
    try { return replaceRows(copySegmentRows(current.value.input.rows, from, to, count, gap), `复制第 ${from}–${to} 步`) }
    catch (cause) { return fail(cause.message) }
  }
  function copyLoop(timing) {
    const result = copyLoopAtomically(current.value?.input, timing, replaceAxis, error)
    if (!result.firstRow) return result
    const { firstRow, ...rest } = result
    return { ...rest, firstKey: keyOf(firstRow) }
  }

  const inspectAxis = () => getAxisInspection(current.value.input, current.value.result)
  return { rows, error, inspectAxis, getSortMoved: () => sortMoved, edit, deleteMany, deleteStepRange, deleteSegment, appendSkill, appendEvent, insertEventBefore, updateEvent, updateRow, inspectSettings, applyRowOverrides, saveRowResources, insertAfter, sortByTime, copySegment, copyLoop }
}
