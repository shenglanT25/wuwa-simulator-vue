import { getTeamView, simulateAxis } from '../engine/bridge.js'
import { getTeamMatrixPlan } from './teamMatrixConfig.js'
import { selectTimingSummary } from '../rotation/axisTiming.js'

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

function summarize(result, input, selectTimingSummaryFn) {
  const summary = selectTimingSummaryFn(result, input.axisTiming ?? input)
  return {
    practicalDamage: finiteOrZero(summary.practicalDamage),
    overtimeDamage: finiteOrZero(summary.overtimeDamage),
    loopDamage: finiteOrZero(summary.loopDamage),
    idealDamage: finiteOrZero(summary.totalDamage ?? result.total),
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

function combinations(attributes) {
  let rows = [{}]
  for (const attr of attributes) {
    rows = rows.flatMap(row => attr.values.map(value => ({ ...row, [attr.id]: value })))
  }
  return rows
}

function variantInputs(input, plan) {
  const members = plan.attributes.filter((attr, index) => index % 2 === 0)
  return combinations(plan.variableAttributes).map(combination => {
    const values = {}
    for (const member of members) {
      const chain = plan.fixed[`${member.slot}.chain`] ?? combination[`${member.slot}.chain`]
      const weapon = plan.fixed[`${member.slot}.weapon`] ?? combination[`${member.slot}.weapon`]
      values[member.memberKey] = { name: member.memberName, slot: member.slot, chain, weapon }
    }
    const next = clonePlain(input)
    next.loadout = { ...(next.loadout ?? {}) }
    next.cardChain = { ...(next.cardChain ?? {}) }
    next.mateChains = { ...(next.mateChains ?? {}) }
    for (const member of members) {
      const value = values[member.memberKey]
      if (member.memberName !== member.memberKey) delete next.loadout[member.memberName]
      next.loadout[member.memberKey] = { ...(next.loadout[member.memberKey] ?? {}), chain: value.chain, weapon: value.weapon }
      if (member.slot === 'main') next.cardChain = { ...next.cardChain, key: member.memberKey, value: value.chain }
      else next.mateChains[member.memberKey] = value.chain
    }
    const changed = members.filter(member => {
      const value = values[member.memberKey]
      const currentChain = plan.attributes.find(attr => attr.id === `${member.slot}.chain`).current
      const currentWeapon = plan.attributes.find(attr => attr.id === `${member.slot}.weapon`).current
      return value.chain !== currentChain || value.weapon !== currentWeapon
    })
    const involved = changed.length ? changed : members
    const key = members.map(member => `${member.memberKey}:c${values[member.memberKey].chain}:w${values[member.memberKey].weapon}`).join('|')
    return {
      key, input: next, values,
      memberKeys: involved.map(member => member.memberKey),
      memberNames: involved.map(member => member.memberName),
      memberKey: involved[0].memberKey, memberName: involved.length === 3 && !changed.length ? '当前配置' : involved.map(member => member.memberName).join('、'),
      chain: values[involved[0].memberKey].chain, weapon: values[involved[0].memberKey].weapon,
      mainChain: values[members[0].memberKey].chain, mainWeapon: values[members[0].memberKey].weapon,
      sub1Chain: values[members[1].memberKey].chain, sub1Weapon: values[members[1].memberKey].weapon,
      sub2Chain: values[members[2].memberKey].chain, sub2Weapon: values[members[2].memberKey].weapon,
    }
  })
}

function prepare(input, config, runtime) {
  const plan = getTeamMatrixPlan(input, config, runtime.getTeamViewFn)
  const baseline = finiteOrZero(summarize(runtime.simulateAxisFn(input), input, runtime.selectTimingSummaryFn).practicalDamage)
  return { plan, baseline, variants: variantInputs(input, plan) }
}

function rowOf(variant, baseline, runtime) {
  const metrics = summarize(runtime.simulateAxisFn(variant.input), variant.input, runtime.selectTimingSummaryFn)
  const { input: ignored, ...row } = variant
  return { ...row, ...metrics, baselineDelta: metrics.practicalDamage - baseline }
}

export function buildTeamMatrix(input, config = {}, options = {}) {
  const runtime = buildOptions(options)
  const { baseline, variants } = prepare(input, config, runtime)
  return variants.map(variant => rowOf(variant, baseline, runtime))
}

const yieldFrame = () => new Promise(resolve => setTimeout(resolve, 0))

// 多轴对比需要「同一份口径」的基准值与变体行，因此把内部能力单独导出；
// buildTeamMatrixAsync 只是取 rows 的薄包装，进度/取消语义与原来逐字相同。
export async function buildTeamMatrixDetailAsync(input, config = {}, options = {}) {
  const { onProgress, signal, ...runtimeOptions } = options
  if (signal?.aborted) throw new DOMException('已取消计算', 'AbortError')
  const runtime = buildOptions(runtimeOptions)
  const { plan, baseline, variants } = prepare(input, config, runtime)
  const rows = []
  for (let index = 0; index < variants.length; index++) {
    if (signal?.aborted) throw new DOMException('已取消计算', 'AbortError')
    const variant = variants[index]
    rows.push(rowOf(variant, baseline, runtime))
    const last = index === variants.length - 1
    if ((index + 1) % 2 === 0 || last) onProgress?.({ completed: index + 1, total: variants.length, current: variant.memberName })
    if ((index + 1) % 2 === 0) await yieldFrame()
  }
  if (signal?.aborted) throw new DOMException('已取消计算', 'AbortError')
  return { plan, baseline, rows }
}

export async function buildTeamMatrixAsync(input, config = {}, options = {}) {
  const { rows } = await buildTeamMatrixDetailAsync(input, config, options)
  return rows
}
