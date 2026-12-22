import { getTeamView } from '../engine/bridge.js'
import { clonePlain } from '../utils/clonePlain.js'
import { selectTimingSummary } from '../rotation/axisTiming.js'
import { stableRankingString } from '../ranking/axisRanking.js'

export const ANALYSIS_CHAINS = [0, 1, 2, 3, 4, 5, 6]
export const ANALYSIS_WEAPONS = [1, 2, 3, 4, 5]
export const ANALYSIS_OVERLAY_LIMIT = 4
export const ANALYSIS_METRICS = [
  { key: 'practicalDamage', label: '实战伤害' }, { key: 'practicalDps', label: '实战 DPS' },
  { key: 'loopDamage', label: '循环伤害' }, { key: 'loopDps', label: '循环 DPS' },
  { key: 'idealDamage', label: '理想伤害' }, { key: 'idealDps', label: '理想 DPS' },
]
export const inputSignature = input => stableRankingString(input)

const named = (map, member) => {
  let value = {}
  for (const [key, next] of Object.entries(map ?? {})) if (key === member.key || key === member.name) value = next ?? {}
  return value
}
export function profileOf(input, members, getTeamViewFn = getTeamView) {
  const views = getTeamViewFn(input)
  return Object.fromEntries(members.map(member => {
    const view = views.find(item => item.key === member.key || item.slot === member.slot)
    const loadout = named(input.loadout, member)
    const panel = named(input.cardPanels, member)
    const fromChains = member.slot === 'main' ? input.cardChain : named(input.mateChains, member)
    const chain = loadout.chain ?? fromChains?.value ?? panel.spec?.chain ?? view?.chain ?? member.chain ?? 0
    const weapon = loadout.weapon ?? panel.spec?.weapon ?? view?.weapon ?? member.weapon ?? 1
    return [member.key, { chain: Number(chain), weapon: Number(weapon) }]
  }))
}

export function applyAnalysisProfile(input, members, profile) {
  if (!input || !Array.isArray(members) || !profile) throw new TypeError('试算需要方案、配队和链阶配置。')
  const next = clonePlain(input)
  next.loadout = { ...(next.loadout ?? {}) }
  for (const member of members) {
    const value = profile[member.key]
    if (!value) continue
    const chain = Number(value.chain), weapon = Number(value.weapon)
    const original = profileOf(input, [member])[member.key]
    const weaponValid = ANALYSIS_WEAPONS.includes(weapon) || (weapon === 0 && original.weapon === 0)
    if (!ANALYSIS_CHAINS.includes(chain) || !weaponValid) throw new RangeError(`${member.name} 的链数或武器阶无效。`)
    const loadout = named(input.loadout, member)
    for (const key of [member.key, member.name]) if (key) delete next.loadout[key]
    next.loadout[member.key] = { ...loadout, chain, weapon }
    for (const key of [member.key, member.name]) {
      const panel = next.cardPanels?.[key]
      if (panel?.live !== true && panel?.spec) {
        next.cardPanels[key] = { ...panel, spec: { ...panel.spec, key: member.key, chain, weapon } }
        if (key !== member.key) delete next.cardPanels[key]
      }
    }
    if (member.slot === 'main' && input.cardChain) next.cardChain = { ...input.cardChain, key: member.key, value: chain }
    else if (member.slot !== 'main' && input.mateChains) {
      const chains = { ...input.mateChains }
      delete chains[member.name]
      chains[member.key] = chain
      next.mateChains = chains
    }
  }
  return next
}

export function makeAxisOverlay(source, members, profile, getTeamViewFn = getTeamView) {
  const input = applyAnalysisProfile(source.input, members, profile)
  const original = profileOf(source.input, members, getTeamViewFn)
  const changes = members.filter(member => profile[member.key]
    && (profile[member.key].chain !== original[member.key].chain || profile[member.key].weapon !== original[member.key].weapon))
  return { key: `${source.key}:profile:${inputSignature(profile)}`, sourceKey: source.key,
    name: changes.length ? `${source.name} · ${changes.map(member => `${member.name} ${profile[member.key].chain}链/${profile[member.key].weapon}阶`).join('、')}` : `${source.name} · 原配置`,
    input, members: getTeamViewFn(input), profile: clonePlain(profile) }
}

export function scanAxisProfiles(profile, memberKey) {
  if (!profile?.[memberKey]) throw new Error('扫描角色不在当前配队中。')
  return ANALYSIS_CHAINS.flatMap(chain => ANALYSIS_WEAPONS.map(weapon => ({
    [memberKey]: { ...profile[memberKey], chain, weapon },
  })))
}
export function comparisonMetrics(snapshot, selectTimingSummaryFn = selectTimingSummary) {
  const summary = selectTimingSummaryFn(snapshot.result, snapshot.input)
  const values = {
    practicalDamage: summary.practicalDamage,
    practicalDps: summary.practicalDps,
    loopDamage: summary.loopFallback ? null : summary.loopDamage,
    loopDps: summary.loopFallback ? null : summary.loopDps,
    idealDamage: summary.totalDamage,
    idealDps: summary.idealDps,
  }
  return {
    total: Number.isFinite(snapshot.result?.total) ? snapshot.result.total : null,
    ...Object.fromEntries(ANALYSIS_METRICS.map(metric => [metric.key,
      Number.isFinite(values[metric.key]) ? values[metric.key] : null])),
  }
}
export function relativeDelta(value, baseline) {
  if (!Number.isFinite(value) || !Number.isFinite(baseline) || baseline === 0) return null
  return (value - baseline) / Math.abs(baseline)
}
export const scenarioFootprint = input => stableRankingString({ critMode: input?.critMode ?? null,
  target: input?.target ?? null, monsters: input?.monsters ?? null, monMode: input?.monMode ?? null, axisTiming: input?.axisTiming ?? null })
export function compareScenarios(scenarios, baselineKey, metric) {
  const baseline = scenarios.find(item => item.key === baselineKey)?.metrics?.[metric] ?? null
  const footprint = scenarios.find(item => item.key === baselineKey)?.input
  return scenarios.map(item => ({ ...item, delta: relativeDelta(item.metrics?.[metric], baseline),
    mismatch: Boolean(footprint && scenarioFootprint(footprint) !== scenarioFootprint(item.input)) }))
}
