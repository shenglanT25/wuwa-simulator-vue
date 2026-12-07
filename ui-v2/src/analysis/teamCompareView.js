import { TEAM_MATRIX_METRICS } from './teamMatrix.js'
import { TEAM_COMPARE_TOP_LIMIT } from './teamCompare.js'
import { formatMatrixWeapon } from './teamMatrixConfig.js'

export const TEAM_COMPARE_COLUMNS = [
  { key: 'rank', label: '排名', numeric: true },
  { key: 'teamName', label: '队伍' },
  { key: 'sourceLabel', label: '来源' },
  { key: 'variantIndex', label: '变体序号', numeric: true },
  { key: 'mainChain', label: '主C链数', numeric: true },
  { key: 'mainWeapon', label: '主C武器阶', numeric: true, weapon: true },
  { key: 'sub1Chain', label: '1号副C链数', numeric: true },
  { key: 'sub1Weapon', label: '1号副C武器阶', numeric: true, weapon: true },
  { key: 'sub2Chain', label: '2号副C链数', numeric: true },
  { key: 'sub2Weapon', label: '2号副C武器阶', numeric: true, weapon: true },
  ...TEAM_MATRIX_METRICS.map(metric => ({ ...metric, numeric: true })),
  { key: 'overtimeDamage', label: '超时总伤', numeric: true },
  { key: 'baselineDelta', label: '相对基准', numeric: true },
]

const textColumns = new Set(['teamName', 'sourceLabel'])

// 排名按当前指标在「所有队伍 × 变体」里全局排；同值时按队伍顺序、变体序号稳定排列。
export function rankTeamCompare(rows, metric = 'practicalDamage') {
  const ranked = [...rows].sort((left, right) => (right[metric] ?? 0) - (left[metric] ?? 0)
    || (left.teamOrder ?? 0) - (right.teamOrder ?? 0) || (left.variantIndex ?? 0) - (right.variantIndex ?? 0))
  const ranks = new Map(ranked.map((row, index) => [row.key, index + 1]))
  return rows.map(row => ({ ...row, rank: ranks.get(row.key) }))
}

export function sortTeamCompare(rows, column = 'rank', direction = 'asc') {
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((left, right) => {
    const a = left[column]
    const b = right[column]
    if (typeof a === 'number' && typeof b === 'number') return (a - b) * factor
    return String(a ?? '').localeCompare(String(b ?? ''), 'zh-CN') * factor
  })
}

export function filterTeamCompare(rows, filters = {}) {
  const { team = 'all', character = 'all' } = filters
  return rows.filter(row => (team === 'all' || row.teamKey === team)
    && (character === 'all' || (row.teamMemberKeys ?? []).includes(character)))
}

export const formatTeamCompareNumber = value => Number.isFinite(value)
  ? new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value) : '—'

export const formatTeamCompareCell = (row, column) => {
  if (column.weapon) return formatMatrixWeapon(row[column.key])
  if (textColumns.has(column.key)) return row[column.key]
  return column.numeric ? formatTeamCompareNumber(row[column.key]) : row[column.key]
}

const csvCell = value => {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

// CSV 一律写引擎原值（武器 0 阶仍是 0），0 阶的界面标注只属于表格单元格。
export function teamCompareCsv(rows) {
  const lines = [TEAM_COMPARE_COLUMNS.map(column => csvCell(column.label)).join(','),
    ...rows.map(row => TEAM_COMPARE_COLUMNS.map(column => csvCell(row[column.key])).join(','))]
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

// 图表：每支队伍一条序列，横轴按相同变体序号对齐；默认只画当前指标 Top 10 队伍。
export function teamCompareChartSeries(rows, summaries, metric = 'practicalDamage', options = {}) {
  const { showAll = false, limit = TEAM_COMPARE_TOP_LIMIT } = options
  const ordered = [...summaries].sort((left, right) => (right.best?.[metric]?.value ?? 0) - (left.best?.[metric]?.value ?? 0))
  const visible = showAll ? ordered : ordered.slice(0, limit)
  return visible.map(item => ({ key: item.teamKey, name: item.teamName,
    variants: rows.filter(row => row.teamKey === item.teamKey).sort((left, right) => left.variantIndex - right.variantIndex) }))
}

export const teamComparePointSelector = key => `.team-compare .team-matrix-chart [data-key="${key}"]`
export const teamCompareRowSelector = (key, mobile = false) => `${mobile ? '.team-compare-cards' : '.team-compare-table'} [data-team-compare-${mobile ? 'card' : 'row'}="${key}"]`