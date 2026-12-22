const text = value => typeof value === 'string' ? value : ''

export function effectOwnersByIndex(effectOwners = []) {
  const map = new Map()
  ;(effectOwners ?? []).forEach((item, position) => {
    if (!item || typeof item !== 'object') return
    const index = Number.isInteger(item.index) ? item.index : position
    map.set(index, item)
  })
  return map
}

export function resolveEffectAttribution(effect = {}, ownerRecord = null) {
  const rec = ownerRecord && typeof ownerRecord === 'object' ? ownerRecord : null
  const by = text(rec?.by) || text(effect?.by)
  const strictOwner = text(rec?.owner) || text(effect?.owner)
  const src = text(rec?.src)
  const why = text(rec?.why)
  const noticeBy = text(effect?.noticeBy)
  const owners = (Array.isArray(rec?.owners) && rec.owners.length ? rec.owners : Array.isArray(effect?.owners) ? effect.owners : [])
    .map(text).filter(Boolean)
  let kind = 'unknown'
  let owner = ''

  if (src === 'dotStep') {
    if (strictOwner) {
      kind = 'dot-single'
      owner = strictOwner
      if (!owners.length) owners.push(strictOwner)
    } else if (owners.length) {
      kind = 'dot-mixed'
    } else {
      kind = 'dot-unknown'
    }
  } else if (noticeBy) {
    kind = 'passive'
    owner = noticeBy
  } else if (strictOwner) {
    kind = 'owner'
    owner = strictOwner
  } else if (by) {
    kind = 'trigger'
    owner = by
  } else {
    const legacy = text(effect?.chr) || text(effect?.owner) || text(effect?.by)
    if (legacy) {
      kind = 'legacy'
      owner = legacy
    }
  }

  const label = kind === 'dot-mixed'
    ? `混合叠层：${owners.join('、') || '参与角色未记录'}（不可精确归属）`
    : kind === 'dot-unknown'
      ? 'DOT归属未记录'
      : owner || '归属未记录'

  return { owner, by, strictOwner, owners, src, why, kind, label }
}
