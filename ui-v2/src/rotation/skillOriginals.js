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
