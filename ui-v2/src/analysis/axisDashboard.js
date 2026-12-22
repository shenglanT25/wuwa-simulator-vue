import { selectSummary } from '../engine/selectors.js'
import { effectOwnersByIndex, resolveEffectAttribution } from './effectAttribution.js'

const finite = value => Number.isFinite(value) ? value : null
const inRange = (time, range) => Number.isFinite(time) && time >= range.start && time <= range.end
const memberKey = (value, members) => members.find(member => member.key === value || member.name === value)?.key ?? value
const memberName = (value, members) => members.find(member => member.key === value || member.name === value)?.name ?? value

function rangeOf(options) {
  const start = Number.isFinite(options.start) ? options.start : 0
  const end = Number.isFinite(options.end) ? options.end : Infinity
  return { start, end }
}

function matchesCharacter(value, character, members, team = false) {
  return !character || character === 'all' || team || memberKey(value, members) === character
}

export function selectDashboardKpis(result, members = [], timingSummary = null) {
  const summary = selectSummary(result, members)
  const values = {
    total: finite(result.total), direct: finite(result.direct), effect: finite(result.effect),
    duration: finite(result.duration), dps: finite(summary.dps),
    hitCount: Array.isArray(result.hits) ? result.hits.length : null,
    stepCount: Array.isArray(result.rows) ? result.rows.length : null,
  }
  if (timingSummary) Object.assign(values, {
    practicalDamage: finite(timingSummary.practicalDamage), overtimeDamage: finite(timingSummary.overtimeDamage),
    startupDamage: finite(timingSummary.startupDamage), loopDamage: finite(timingSummary.loopDamage),
    practicalDps: finite(timingSummary.practicalDps), loopDps: finite(timingSummary.loopDps), idealDps: finite(timingSummary.idealDps),
  })
  return {
    ...values,
    shares: summary.shares.map(part => ({ ...part, damage: finite(part.damage), share: finite(part.share) })),
    missing: Object.entries(values).filter(([, value]) => value === null).map(([key]) => key),
  }
}

export function selectDamageBySecond(result, options = {}) {
  const { members = [], character = 'all' } = options
  const range = rangeOf(options)
  const seconds = new Map()
  const bucketOf = time => {
    const second = Math.floor(time)
    if (!seconds.has(second)) seconds.set(second, { second, start: second, end: second + 1,
      total: 0, direct: 0, effect: 0, unattributedEffect: 0, byCharacter: new Map() })
    return seconds.get(second)
  }
  const addCharacter = (bucket, value, damage) => {
    const key = memberKey(value, members)
    const current = bucket.byCharacter.get(key) ?? { key, name: memberName(value, members), damage: 0 }
    current.damage += damage
    bucket.byCharacter.set(key, current)
  }
  for (const hit of result.hits ?? []) {
    if (!inRange(hit.t, range) || !matchesCharacter(hit.chr, character, members)) continue
    const bucket = bucketOf(hit.t)
    const damage = finite(hit.dmg) ?? 0
    bucket.direct += damage
    bucket.total += damage
    addCharacter(bucket, hit.chr, damage)
  }
  const effectOwners = effectOwnersByIndex(result.effectOwners ?? [])
  for (const [index, effect] of (result.effectDetails ?? []).entries()) {
    if (!inRange(effect.t, range)) continue
    const attribution = resolveEffectAttribution(effect, effectOwners.get(index) ?? result.effectOwners?.[index] ?? null)
    const owner = attribution.owner || null
    if (character !== 'all' && (!owner || memberKey(owner, members) !== character)) continue
    const bucket = bucketOf(effect.t)
    const damage = finite(effect.dmg) ?? 0
    bucket.effect += damage
    bucket.total += damage
    if (owner) addCharacter(bucket, owner, damage)
    else bucket.unattributedEffect += damage
  }
  return [...seconds.values()].sort((left, right) => left.second - right.second)
    .map(bucket => ({ ...bucket, byCharacter: [...bucket.byCharacter.values()] }))
}

export function selectTopHits(result, options = {}) {
  const { members = [], character = 'all', limit = 10 } = options
  const range = rangeOf(options)
  return (result.hits ?? []).map((hit, hitIndex) => ({ hit, hitIndex }))
    .filter(({ hit }) => inRange(hit.t, range) && matchesCharacter(hit.chr, character, members))
    .sort((left, right) => (right.hit.dmg - left.hit.dmg) || (left.hit.t - right.hit.t) || (left.hitIndex - right.hitIndex))
    .slice(0, Number.isInteger(limit) && limit > 0 ? limit : 10)
    .map(({ hit, hitIndex }) => ({
      key: `hit-${hitIndex}`, hitIndex, t: hit.t, chr: hit.chr,
      name: hit.name || hit.sid || '未命名命中', skill: hit.code || hit.sid || '未知技能',
      damage: finite(hit.dmg), buffIds: hit.buffIds ?? [], buffNames: hit.buffs ?? [],
      rowIndex: Number.isInteger(hit.rowIdx) && result.rows?.[hit.rowIdx]?.hitIndexes?.includes(hitIndex) ? hit.rowIdx : null,
    }))
}

export function selectBuffUsage(result, options = {}) {
  const { members = [], character = 'all', query = '' } = options
  const range = rangeOf(options)
  const search = String(query).trim().toLocaleLowerCase('zh-CN')
  const groups = new Map()
  for (const buff of result.buffs ?? []) {
    if (!Number.isFinite(buff.start) || !Number.isFinite(buff.end) || buff.start > buff.end) continue
    if (buff.end < range.start || buff.start > range.end) continue
    const owner = buff.chr ?? buff.owner ?? buff.who ?? null
    if (!matchesCharacter(owner, character, members, buff.team === true)) continue
    const label = `${buff.name || buff.id || '未命名 Buff'} ${buff.id || ''}`.toLocaleLowerCase('zh-CN')
    if (search && !label.includes(search)) continue
    const key = `${buff.id ?? 'buff'}:${owner ?? ''}`
    if (!groups.has(key)) groups.set(key, { key, id: buff.id ?? null, name: buff.name || buff.id || '未命名 Buff',
      owner, team: buff.team === true, windows: [], triggerCount: 0, totalDuration: 0,
      firstT: buff.start, lastT: buff.end, hitCount: 0, associatedHits: [] })
    const group = groups.get(key)
    const clippedStart = Math.max(range.start, buff.start)
    const clippedEnd = Math.min(range.end, buff.end)
    group.windows.push({ start: buff.start, end: buff.end, clippedStart, clippedEnd })
    group.triggerCount++
    group.totalDuration += Math.max(0, clippedEnd - clippedStart)
    group.firstT = Math.min(group.firstT, buff.start)
    group.lastT = Math.max(group.lastT, buff.end)
  }
  for (const [hitIndex, hit] of (result.hits ?? []).entries()) {
    if (!inRange(hit.t, range) || !matchesCharacter(hit.chr, character, members)) continue
    for (const group of groups.values()) {
      if (!hit.buffIds?.includes(group.id)) continue
      if (!group.windows.some(window => hit.t >= window.start && hit.t <= window.end)) continue
      group.hitCount++
      group.associatedHits.push({ hitIndex, t: hit.t, chr: hit.chr, name: hit.name || hit.sid, damage: finite(hit.dmg) })
    }
  }
  return [...groups.values()].sort((left, right) => left.firstT - right.firstT || right.totalDuration - left.totalDuration)
}

export function selectResourceSeries(result, range = { start: 0, end: Infinity }) {
  return (result.hits ?? [])
    .filter(hit => hit.zf && inRange(hit.t, range))
    .map(hit => ({
      t: hit.t,
      yan: Number.isFinite(hit.zf.yan) ? hit.zf.yan : null,
      embers: Number.isFinite(hit.zf.embers) ? hit.zf.embers : null,
    }))
}

export function selectTimelineHits(result, options = {}) {
  const { members = [], character = 'all', damage = 'all' } = options
  const range = rangeOf(options)
  return (result.hits ?? []).map((hit, hitIndex) => ({
    hitIndex, t: hit.t, damage: finite(hit.dmg) ?? 0, chr: hit.chr,
    rowIndex: Number.isInteger(hit.rowIdx) ? hit.rowIdx : null,
    actor: memberKey(hit.chr, members), actorName: memberName(hit.chr, members),
    name: hit.name || hit.sid || '未命名命中', skill: hit.code || hit.sid || '未知技能',
    auto: hit.auto === true, buffIds: hit.buffIds ?? [],
  })).filter(hit => inRange(hit.t, range) && matchesCharacter(hit.chr, character, members)
    && (damage === 'all' || (damage === 'auto' ? hit.auto : !hit.auto)))
}

export function selectDamageLane(result, options = {}) {
  const hits = selectTimelineHits(result, options)
  if (options.mode === 'hit') {
    return { mode: 'hit', items: hits, max: Math.max(1, ...hits.map(hit => hit.damage)) }
  }
  const seconds = new Map()
  for (const hit of hits) {
    const second = Math.floor(hit.t)
    if (!seconds.has(second)) seconds.set(second, { second, start: second, end: second + 1, total: 0, items: [], byCharacter: new Map() })
    const bucket = seconds.get(second)
    bucket.total += hit.damage
    bucket.items.push(hit)
    const part = bucket.byCharacter.get(hit.actor) ?? { key: hit.actor, name: hit.actorName, damage: 0 }
    part.damage += hit.damage
    bucket.byCharacter.set(hit.actor, part)
  }
  const items = [...seconds.values()].sort((left, right) => left.second - right.second)
    .map(bucket => ({ ...bucket, byCharacter: [...bucket.byCharacter.values()] }))
  return { mode: 'sec', items, max: Math.max(1, ...items.map(item => item.total)) }
}

export function selectBuffCoverage(result, options = {}) {
  const { members = [], owner = 'all', group = 'role' } = options
  const range = rangeOf(options)
  const memberOf = value => members.find(member => [member.key, member.name].includes(value))
  const rows = []
  for (const [index, buff] of (result.buffs ?? []).entries()) {
    if (buff.gated || !Number.isFinite(buff.start) || !Number.isFinite(buff.end) || buff.start > buff.end) continue
    if (buff.end < range.start || buff.start > range.end) continue
    const rawOwner = buff.chr ?? buff.owner ?? buff.who ?? null
    const member = memberOf(rawOwner)
    const slot = member?.slot ?? 'team'
    if (owner !== 'all' && owner !== slot) continue
    const sourceRow = (result.rows ?? []).find(row => !row.event && Math.abs(Number(row.t) - Number(buff.start)) <= 0.006)
    const sourceHit = sourceRow ? (result.hits ?? []).find(hit => hit.rowIdx === sourceRow.rowIndex) : null
    rows.push({
      id: `${buff.id ?? 'buff'}:${index}`,
      buffId: buff.id ?? null,
      name: buff.name || buff.id || '未命名 Buff',
      owner: member?.key ?? rawOwner,
      ownerName: member?.name ?? rawOwner ?? '队伍',
      slot,
      start: Math.max(range.start, buff.start),
      end: Math.min(range.end, buff.end),
      rawStart: buff.start,
      rawEnd: buff.end,
      triggerKind: sourceRow ? 'skill' : 'passive',
      sourceRowIndex: sourceRow?.rowIndex ?? null,
      sourceChr: sourceRow?.chr ?? rawOwner,
      sourceSkill: sourceRow?.skill ?? null,
      sourceSkillName: sourceHit?.name || sourceRow?.skill || null,
    })
  }
  if (group === 'buff') return [{ id: 'buff', label: 'Buff', items: rows.map((row, index) => ({ ...row, lane: index })), rowCount: rows.length }]
  const defs = [
    { id: 'main', label: '主C' },
    { id: 'sub1', label: '副C1' },
    { id: 'sub2', label: '副C2' },
    { id: 'team', label: '队伍' },
  ]
  return defs.flatMap(def => {
    const items = rows.filter(row => row.slot === def.id).sort((left, right) => left.start - right.start || left.end - right.end)
    if (!items.length) return []
    const packEnds = []
    for (const item of items) {
      let lane = packEnds.findIndex(end => end <= item.start + 1e-6)
      if (lane < 0) { lane = packEnds.length; packEnds.push(item.end) }
      else packEnds[lane] = item.end
      item.lane = lane
    }
    const member = members.find(item => item.slot === def.id)
    return [{ ...def, label: `${def.label}${member ? ` · ${member.name}` : ''}`, items, rowCount: packEnds.length }]
  })
}

export function selectEffectSummary(result, options = {}) {
  const { members = [], character = 'all' } = options
  const range = rangeOf(options)
  const groups = new Map()
  let unattributedDamage = 0
  let unattributedCount = 0
  const effectOwners = effectOwnersByIndex(result.effectOwners ?? [])
  for (const [index, effect] of (result.effectDetails ?? []).entries()) {
    if (!inRange(effect.t, range)) continue
    const attribution = resolveEffectAttribution(effect, effectOwners.get(index) ?? result.effectOwners?.[index] ?? null)
    const owner = attribution.owner || null
    if (character !== 'all' && (!owner || memberKey(owner, members) !== character)) continue
    const name = effect.name || '未命名效应'
    if (!groups.has(name)) groups.set(name, { name, damage: 0, count: 0, firstT: effect.t, lastT: effect.t,
      maxStacks: finite(effect.stacks), unattributed: !owner, details: [] })
    const group = groups.get(name)
    const damage = finite(effect.dmg) ?? 0
    group.damage += damage
    group.count++
    group.firstT = Math.min(group.firstT, effect.t)
    group.lastT = Math.max(group.lastT, effect.t)
    group.maxStacks = Math.max(group.maxStacks ?? 0, finite(effect.stacks) ?? 0)
    group.unattributed = group.unattributed || !owner
    group.details.push({ index, t: effect.t, name, stacks: finite(effect.stacks), ticks: finite(effect.ticks),
      damage: finite(effect.dmg), boost: finite(effect.boost), convert: effect.convert ?? null,
      owner, triggerBy: attribution.by, attribution, attributionLabel: attribution.label })
    if (!owner) { unattributedDamage += damage; unattributedCount++ }
  }
  const items = [...groups.values()].sort((left, right) => right.damage - left.damage)
  return { items, total: items.reduce((sum, item) => sum + item.damage, 0), unattributedDamage, unattributedCount }
}
