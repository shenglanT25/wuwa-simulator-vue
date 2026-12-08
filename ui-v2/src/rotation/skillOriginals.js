import records from 'virtual:skill-originals'

// 数据表与原文缓存对漂泊者属性后缀使用不同的连接符。
const actorName = name => name.replace(/^漂泊者·(导电|气动|衍射|湮灭)$/, '漂泊者-$1')
const byActor = new Map()
for (const [actor, name, branch, text] of records) {
  const key = actorName(actor)
  if (!byActor.has(key)) byActor.set(key, [])
  byActor.get(key).push({ name, branch, text })
}

export function findSkillOriginal(actor, skill) {
  if (!actor || !skill) return null
  const entries = byActor.get(actorName(actor)) ?? []
  for (const name of new Set([skill.name, skill.group].filter(Boolean))) {
    const matches = entries.filter(entry => entry.name === name)
    const sameBranch = matches.filter(entry => entry.branch === skill.branch)
    const candidates = sameBranch.length ? sameBranch : matches
    if (!candidates.length) continue
    const [first] = candidates
    // 同名缓存项仅在分支与正文一致时合并，不猜测有分歧的正文。
    return candidates.every(entry => entry.branch === first.branch && entry.text === first.text) ? first : null
  }
  return null
}

export function skillOriginalLines(original, skill, code) {
  const lines = (original?.text ?? '').split('\n').map(text => ({ text, current: false }))
  if (!original || !skill) return lines
  const names = [skill.name, skill.group].filter(Boolean)
    .flatMap(name => [name, name.replace(/(?:基础)?伤害$/, '')])
  const keys = [...new Set([...names, code, skill.code, skill.id, skill.sname]
    .filter(key => typeof key === 'string' && key.trim()).map(key => key.trim()))]
  const find = predicate => {
    for (const key of keys) {
      const index = lines.findIndex(line => predicate(line.text.trim(), key))
      if (index >= 0) return index
    }
    return -1
  }
  // 先找任何键的整行精确命中，再找标题式前缀，最后才退化为包含命中。
  // 例如 group 是分支名、sname 是子技能名时，精确标题优先于正文中的提及。
  let current = find((text, key) => text === key)
  if (current < 0) current = find((text, key) => text.startsWith(key) && /^[（(：:·\-—\s]*$/.test(text.slice(key.length)))
  if (current < 0) current = find((text, key) => text.includes(key))
  if (current >= 0) lines[current].current = true
  return lines
}
