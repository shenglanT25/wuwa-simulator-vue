import { computed } from 'vue'
import { modeAtTime, skillsForMode } from './modeTimeline.js'
import { skillDescription } from './skillOptions.js'
import { selectFollowUps } from './followUps.js'
import { formatDamage } from '../format/damage.js'

export function useAxisRowDisplay(props) {
  const memberByActor = computed(() => new Map(props.members.flatMap(member => [[member.key, member], [member.name, member]])))
  const rowMode = row => modeAtTime(memberByActor.value.get(row?.chr), props.rows, row?.t)
  const rowSkills = row => skillsForMode(memberByActor.value.get(row?.chr), rowMode(row))
  const rowSkill = row => memberByActor.value.get(row?.chr)?.skills.find(skill => skill.id === row?.skill)
  function rowSkillDescription(row) {
    const skill = rowSkill(row)
    return skill?.name && skill.name !== skill.id ? skillDescription(skill) : ''
  }
  function rowCardDescription(row) {
    return [rowMode(row) ? `模态 · ${rowMode(row)}` : '', rowSkillDescription(row)].filter(Boolean).join(' · ')
  }
  const followUps = computed(() => selectFollowUps(props.rows, props.result))
  const followUpSummary = row => followUps.value.byRowIndex.get(row.rowIndex)
  const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
  function followUpTitle(row) {
    const bucket = followUpSummary(row)
    if (!bucket) return ''
    const parts = []
    if (bucket.auto) parts.push(`自动协同 ${bucket.auto} 笔`)
    if (bucket.attach) parts.push(`同次施放追加 ${bucket.attach} 笔`)
    return `${parts.join('，')}，合计 ${formatDamage(bucket.total)}，至第 ${format.format(bucket.until)} 秒。本行直伤与派生分列，未重复计入。`
  }
  return { memberByActor, rowMode, rowSkills, rowSkill, rowCardDescription, followUps, followUpSummary, followUpTitle }
}
