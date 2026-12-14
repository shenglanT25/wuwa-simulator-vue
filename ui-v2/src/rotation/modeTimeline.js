const MODE_EPSILON = 1e-9

// 只收原文明确限定「处于共鸣模态·X 时才可生效/可施放」的技能。
// 洛瑟菈 a11/a21/a41 在两模态下都会改变伤害类型，但并非不可施放，故不按 effectMode 过滤。
// 来源：_scripts/_appfeng-cache/{1210,1509,1311}.json。
// 导出供 C680 做生产件反向自证；运行时应视为只读。
export const MODE_ONLY_SKILLS = {
  爱弥斯: { e21: ['震谐'] },
  琳奈: { e21: ['震谐'] },
  心: {
    变1: ['电磁'],
    变2: ['同奏'],
    变3: ['同奏'],
    变4: ['电磁'],
    变5: ['同奏'],
    变6: ['同奏'],
  },
}

export function modeAtTime(member, rows, time) {
  const modes = member?.echo?.modes
  if (!Array.isArray(modes) || !modes.length) return ''
  const at = Number(time)
  if (!Number.isFinite(at)) return member.echo.mode || modes[0]
  const switches = []
  for (const [index, row] of (rows ?? []).entries()) {
    if (row?.event !== 'modeSwitch' || !row.mode) continue
    if (![member.key, member.name].includes(row.chr)) continue
    const t = Number(row.t)
    if (!Number.isFinite(t) || t > at + MODE_EPSILON) continue
    switches.push({ t, index, mode: row.mode })
  }
  // 与引擎 modeTLInit 同口径：按时间排序，同刻取轴序最后一条。
  switches.sort((a, b) => a.t - b.t || a.index - b.index)
  return switches.length ? switches.at(-1).mode : member.echo.mode || modes[0]
}

export function nextRowTime(rows) {
  if (!rows?.length) return 0
  const t = Number(rows.at(-1).t)
  return Number.isFinite(t) ? Number((t + 0.5).toFixed(2)) : 0
}

export function skillsForMode(member, mode) {
  const skills = member?.skills ?? []
  if (!member?.echo?.modes?.length || !mode) return skills
  const rules = MODE_ONLY_SKILLS[member.name] ?? {}
  return skills.filter(skill => {
    if (Array.isArray(skill.modes)) return skill.modes.includes(mode)
    const only = rules[skill.id]
    return !only || only.includes(mode)
  })
}

export function isSkillAvailable(member, mode, skillId) {
  return skillsForMode(member, mode).some(skill => skill.id === skillId)
}
