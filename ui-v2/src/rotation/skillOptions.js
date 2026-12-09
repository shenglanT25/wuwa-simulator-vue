export function skillDescription(skill) {
  const name = skill.name || skill.id
  const subbranch = skill.group || skill.sname
  return `${subbranch && subbranch !== name && subbranch !== skill.branch ? `${subbranch} · ` : ''}${name}`
}

export function skillOptionLabel(skill) {
  // ★ C704：响应派生技能（数据侧 `harmResp.respSkill`）在轴里**不计直伤** —— 选项上先标出来，
  //   引擎侧 `Engine.Damage.hit` 会拒绝直伤并写 `detail.respDerived`（行检查器里说明原因）。
  return `${skillDescription(skill)}（${skill.id}）${skill.respOnly ? ' · 响应派生·不计直伤' : ''}`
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
