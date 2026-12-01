export function skillDescription(skill) {
  const name = skill.name || skill.id
  const subbranch = skill.group || skill.sname
  return `${subbranch && subbranch !== name && subbranch !== skill.branch ? `${subbranch} · ` : ''}${name}`
}

export function skillOptionLabel(skill) {
  return `${skillDescription(skill)}（${skill.id}）`
}

export function groupSkillOptions(skills) {
  const groups = new Map()
  for (const skill of skills) {
    const branch = skill.branch || skill.type || '其他技能'
    if (!groups.has(branch)) groups.set(branch, [])
    groups.get(branch).push(skill)
  }
  return groups
}
