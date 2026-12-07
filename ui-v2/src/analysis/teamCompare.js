import { getTeamView, simulateAxis } from '../engine/bridge.js'
import { rankingCacheKey, stableRankingString } from '../ranking/axisRanking.js'
import { selectTimingSummary } from '../rotation/axisTiming.js'
import { buildTeamMatrixDetailAsync, TEAM_MATRIX_METRICS } from './teamMatrix.js'
import { getTeamMatrixPlan } from './teamMatrixConfig.js'

const METRIC_KEYS = TEAM_MATRIX_METRICS.map(item => item.key)

// 多轴对比只有「主C / 1号副C / 2号副C」三个槽位，不绑定具体角色名：同一套配置应用到所有选中队伍。
export const TEAM_COMPARE_SLOTS = [
  { slot: 'main', label: '主C' },
  { slot: 'sub1', label: '1号副C' },
  { slot: 'sub2', label: '2号副C' },
]

export const TEAM_COMPARE_ATTRIBUTES = TEAM_COMPARE_SLOTS.flatMap(({ slot, label }) => [
  { id: `${slot}.chain`, slot, type: 'chain', label: `${label} · 共鸣链`, shortLabel: `${label}链数`, current: 0 },
  { id: `${slot}.weapon`, slot, type: 'weapon', label: `${label} · 武器阶`, shortLabel: `${label}武器阶`, current: 1 },
])

export const TEAM_COMPARE_TOP_LIMIT = 10
export const TEAM_COMPARE_WARN_ROWS = 1000

// 默认：主C 0 链（定量）、三把武器 1 阶（定量），1/2 号副C 链数 0–6 做对比 ⇒ 每队 49 个变体。
export function defaultTeamCompareConfig() {
  return { fixed: { 'main.chain': 0, 'main.weapon': 1, 'sub1.weapon': 1, 'sub2.weapon': 1 }, chainValues: {} }
}

const abortError = () => Object.assign(new Error('多轴对比已取消'), { name: 'AbortError' })

export function teamCompareConfigKey(config = {}) {
  const chainValues = Object.fromEntries(Object.entries(config.chainValues ?? {}).map(([id, values]) => [id,
    Array.isArray(values) ? [...new Set(values.map(Number))].sort((left, right) => left - right) : values]))
  return stableRankingString({ fixed: config.fixed ?? {}, chainValues })
}

// 与 DPS 排行同一套输入指纹 + 配置签名：相同队伍 + 相同配置不重复算。
export const teamCompareCacheKey = (input, config = {}) => `${rankingCacheKey(input)}|${teamCompareConfigKey(config)}`

export function describeTeams(candidates = [], config = {}, runtime = {}) {
  const getTeamViewFn = runtime.getTeamViewFn ?? getTeamView
  return candidates.map((candidate, index) => {
    const base = { key: candidate.key, name: candidate.name, source: candidate.source, sourceLabel: candidate.sourceLabel,
      team: candidate.team, input: candidate.input, order: index, plan: null, error: '' }
    if (!candidate.input) return { ...base, error: candidate.error || '无法读取计算输入' }
    try {
      return { ...base, plan: getTeamMatrixPlan(candidate.input, config, getTeamViewFn) }
    } catch (cause) {
      return { ...base, error: cause?.message ?? String(cause) }
    }
  })
}

// 组合数预览 = 选中队伍数 × 每队变体数；超过 1000 条仍允许，但界面必须给出明确警告与取消入口。
export function buildTeamComparePreview(candidates = [], selectedKeys = [], config = {}, runtime = {}) {
  const keys = new Set(selectedKeys)
  const selected = candidates.filter(candidate => keys.has(candidate.key))
  if (!selected.length) return { valid: false, error: '请至少选择一支队伍', teams: 0, perTeam: 0, total: 0, warning: false, plan: null }
  const described = describeTeams(selected, config, runtime)
  const broken = described.find(item => item.error)
  if (broken) return { valid: false, error: `${broken.name}：${broken.error}`, teams: selected.length, perTeam: 0, total: 0, warning: false, plan: null }
  const total = described.reduce((sum, item) => sum + item.plan.count, 0)
  return { valid: true, error: '', teams: selected.length, perTeam: described[0].plan.count, total,
    warning: total > TEAM_COMPARE_WARN_ROWS, plan: described[0].plan }
}

const chainAttributes = plan => plan.attributes.filter(attr => attr.type === 'chain')
const memberLabel = row => TEAM_COMPARE_SLOTS.map(({ slot, label }) => `${label} ${row[`${slot}Chain`]}链/${row[`${slot}Weapon`]}阶`).join(' · ')

function decorateRows(team, detailRows) {
  const members = chainAttributes(team.plan)
  return detailRows.map((row, index) => {
    const globalKey = `${team.key}#${index + 1}`
    return { ...row, key: globalKey, globalKey, variantKey: row.key, variantIndex: index + 1,
      teamKey: team.key, teamName: team.name, source: team.source, sourceLabel: team.sourceLabel, teamOrder: team.order,
      teamMemberKeys: members.map(member => member.memberKey), teamMemberNames: members.map(member => member.memberName) }
  })
}

function summarizeTeam(team, teamRows, baseline) {
  const best = {}
  for (const metric of METRIC_KEYS) {
    let bestRow = teamRows[0] ?? null
    for (const row of teamRows) if ((row[metric] ?? 0) > (bestRow?.[metric] ?? 0)) bestRow = row
    best[metric] = bestRow
      ? { value: bestRow[metric], variantIndex: bestRow.variantIndex, key: bestRow.key, config: memberLabel(bestRow) }
      : { value: 0, variantIndex: 0, key: '', config: '' }
  }
  const members = chainAttributes(team.plan)
  return {
    teamKey: team.key, teamName: team.name, source: team.source, sourceLabel: team.sourceLabel, teamMembers: team.team,
    memberKeys: members.map(member => member.memberKey), memberNames: members.map(member => member.memberName),
    variantCount: teamRows.length,
    currentPracticalDamage: baseline,
    best,
    bestPracticalDamage: best.practicalDamage.value, bestPracticalVariantIndex: best.practicalDamage.variantIndex,
    bestPracticalVariant: best.practicalDamage.config,
    bestLoopDamage: best.loopDamage.value, bestLoopVariantIndex: best.loopDamage.variantIndex,
    bestIdealDamage: best.idealDamage.value, bestIdealVariantIndex: best.idealDamage.variantIndex,
    improvement: best.practicalDamage.value - baseline,
  }
}

export async function buildTeamCompareAsync(candidates = [], config = {}, options = {}) {
  const { onProgress, signal, cache = new Map(), simulateAxisFn = simulateAxis,
    getTeamViewFn = getTeamView, selectTimingSummaryFn = selectTimingSummary } = options
  if (signal?.aborted) throw abortError()
  const teams = describeTeams(candidates, config, { getTeamViewFn })
  const errors = teams.filter(team => team.error || !team.plan)
    .map(team => ({ teamKey: team.key, teamName: team.name, source: team.source, sourceLabel: team.sourceLabel, error: team.error || '无法生成变体' }))
  const usable = teams.filter(team => !team.error && team.plan)
  const total = usable.reduce((sum, team) => sum + team.plan.count, 0)
  const rows = []
  const summaries = []
  let completed = 0
  const report = (currentTeam, value = completed) => onProgress?.({ completed: value, total, currentTeam })
  for (const team of usable) {
    if (signal?.aborted) throw abortError()
    report(team.name)
    const cacheKey = teamCompareCacheKey(team.input, config)
    let detail = cache.get(cacheKey)
    if (detail) {
      report(team.name, completed + detail.rows.length)
    } else {
      detail = await buildTeamMatrixDetailAsync(team.input, config, { signal, getTeamViewFn, simulateAxisFn, selectTimingSummaryFn,
        onProgress: value => report(team.name, completed + value.completed) })
      cache.set(cacheKey, detail)
    }
    // 取消必须立即停止且不返回半成品：任何一处中断都整体抛出 AbortError，缓存也不写入半份结果。
    if (signal?.aborted) throw abortError()
    const teamRows = decorateRows(team, detail.rows)
    rows.push(...teamRows)
    summaries.push(summarizeTeam(team, teamRows, detail.baseline))
    completed += teamRows.length
    report(team.name, completed)
  }
  if (signal?.aborted) throw abortError()
  return { rows, summaries, errors }
}