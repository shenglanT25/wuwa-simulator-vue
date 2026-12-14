const ownerAliases = { 漂电: '漂泊者-导电', 漂衍: '漂泊者-衍射', 漂湮: '漂泊者-湮灭' }

export function axisFieldOwner(field, characters = []) {
  const label = String(field?.label || '')
  if (!label) return null
  const names = [...new Set(characters.map(character => character?.name).filter(Boolean))]
    .sort((left, right) => right.length - left.length)
  for (const name of names) {
    if (label === name || label.startsWith(`${name}·`) || label.startsWith(`${name} `)) return name
  }
  const prefix = label.split('·')[0].trim()
  if (ownerAliases[prefix]) return ownerAliases[prefix]
  if (field?.key === 'xkMain' || prefix === '交响诗') return '夏空'
  return null
}

export function activeAxisCharacters(input, members = []) {
  const active = new Set()
  for (const row of input?.rows ?? []) {
    if (!row?.chr) continue
    active.add(row.chr)
    const member = members.find(item => [item.key, item.name].includes(row.chr))
    if (member) { active.add(member.key); active.add(member.name) }
  }
  return active
}

export function filterAxisFields(fields = [], input, members = [], characters = []) {
  const active = activeAxisCharacters(input, members)
  return fields.filter(field => {
    const owner = axisFieldOwner(field, characters)
    if (!owner) return true
    if (active.has(owner)) return true
    const member = members.find(item => item.name === owner || item.key === owner)
    return Boolean(member && (active.has(member.key) || active.has(member.name)))
  })
}
