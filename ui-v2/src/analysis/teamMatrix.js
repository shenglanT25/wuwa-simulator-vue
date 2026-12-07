import { getTeamView, simulateAxis } from '../engine/bridge.js'
import { selectTimingSummary } from '../rotation/axisTiming.js'

const CHAINS = [0, 1, 2, 3, 4, 5, 6]
const WEAPONS = [1, 5]
const clonePlain = value => JSON.parse(JSON.stringify(value))
const finiteOrZero = value => Number.isFinite(value) ? value : 0

export const TEAM_MATRIX_METRICS = [
  { key: 'practicalDamage', label: '实战总伤' },
  { key: 'loopDamage', label: '循环总伤' },
  { key: 'idealDamage', label: '理想总伤' },
  { key: 'practicalDps', label: '实战 DPS' },
  { key: 'loopDps', label: '循环 DPS' },
  { key: 'idealDps', label: '理想 DPS' },
]

function variantInputs(input, members) {
  const variants = []
  for (const member of members) {
    for (const chain of CHAINS) for (const weapon of WEAPONS) {
      const next = clonePlain(input)
      const loadout = { ...(next.loadout ?? {}), [member.key]: { ...(next.loadout?.[member.key] ?? {}), chain, weapon } }
      next.loadout = loadout
      if (member.slot === 'main') next.cardChain = { ...(next.cardChain ?? {}), key: member.key, value: chain }
      else next.mateChains = { ...(next.mateChains ?? {}), [member.key]: chain }
      variants.push({
        key: `${member.key}:c${chain}:w${weapon}`,
        memberKey: member.key,
        memberName: member.name,
        chain,
        weapon,
        input: next,
      })
    }
  }
  return variants
}

function summarize(result, input, selectTimingSummaryFn) {
  const summary = selectTimingSummaryFn(result, input.axisTiming ?? input)
  const idealDamage = finiteOrZero(summary.totalDamage ?? result.total)
  return {
    practicalDamage: finiteOrZero(summary.practicalDamage),
    overtimeDamage: finiteOrZero(summary.overtimeDamage),
    loopDamage: finiteOrZero(summary.loopDamage),
    idealDamage,
    practicalDps: finiteOrZero(summary.practicalDps),
    loopDps: finiteOrZero(summary.loopDps),
    idealDps: finiteOrZero(summary.idealDps),
  }
}

function buildOptions(options) {
  return {
    getTeamViewFn: options.getTeamViewFn ?? getTeamView,
    simulateAxisFn: options.simulateAxisFn ?? simulateAxis,
    selectTimingSummaryFn: options.selectTimingSummaryFn ?? selectTimingSummary,
  }
}

function summarizeOnce(result, input, runtime) {
  return summarize(result, input, runtime.selectTimingSummaryFn)
}

export function buildTeamMatrix(input, options = {}) {
  const runtime = buildOptions(options)
  const members = runtime.getTeamViewFn(input)
  if (!Array.isArray(members) || members.length !== 3) throw new Error('养成对比需要当前队伍恰好有 3 名成员')
  const baseline = finiteOrZero(summarizeOnce(runtime.simulateAxisFn(input), input, runtime).practicalDamage)
  return variantInputs(input, members).map(variant => {
    const result = runtime.simulateAxisFn(variant.input)
    const metrics = summarize(result, variant.input, runtime.selectTimingSummaryFn)
    return { key: variant.key, memberKey: variant.memberKey, memberName: variant.memberName,
      chain: variant.chain, weapon: variant.weapon, ...metrics,
      baselineDelta: metrics.practicalDamage - baseline }
  })
}

const yieldFrame = () => new Promise(resolve => setTimeout(resolve, 0))

export async function buildTeamMatrixAsync(input, options = {}) {
  const { onProgress, signal, ...runtimeOptions } = options
  if (signal?.aborted) throw new DOMException('已取消计算', 'AbortError')
  const runtime = buildOptions(runtimeOptions)
  const members = runtime.getTeamViewFn(input)
  if (!Array.isArray(members) || members.length !== 3) throw new Error('养成对比需要当前队伍恰好有 3 名成员')
  const baseline = finiteOrZero(summarizeOnce(runtime.simulateAxisFn(input), input, runtime).practicalDamage)
  const variants = variantInputs(input, members)
  const rows = []
  for (let index = 0; index < variants.length; index++) {
    if (signal?.aborted) throw new DOMException('已取消计算', 'AbortError')
    const variant = variants[index]
    const result = runtime.simulateAxisFn(variant.input)
    const metrics = summarize(result, variant.input, runtime.selectTimingSummaryFn)
    rows.push({ key: variant.key, memberKey: variant.memberKey, memberName: variant.memberName,
      chain: variant.chain, weapon: variant.weapon, ...metrics,
      baselineDelta: metrics.practicalDamage - baseline })
    if ((index + 1) % 2 === 0) {
      onProgress?.({ completed: index + 1, total: variants.length, current: variant.memberName })
      await yieldFrame()
    }
  }
  if (signal?.aborted) throw new DOMException('已取消计算', 'AbortError')
  return rows
}
