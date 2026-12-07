import { TEAM_MATRIX_METRICS } from './teamMatrix.js'

export const TEAM_MATRIX_COLUMNS = [
  { key: 'rank', label: '排名', numeric: true },
  { key: 'memberName', label: '角色' },
  { key: 'chain', label: '链数', numeric: true },
  { key: 'weapon', label: '武器阶', numeric: true },
  ...TEAM_MATRIX_METRICS.map(metric => ({ ...metric, numeric: true })),
  { key: 'overtimeDamage', label: '超时总伤', numeric: true },
  { key: 'baselineDelta', label: '相对基准', numeric: true },
]

export function rankTeamMatrix(rows, metric = 'practicalDamage') {
  const ranked = [...rows].sort((a, b) => (b[metric] ?? 0) - (a[metric] ?? 0))
  const ranks = new Map(ranked.map((row, index) => [row.key, index + 1]))
  return rows.map(row => ({ ...row, rank: ranks.get(row.key) }))
}

export function sortTeamMatrix(rows, column = 'rank', direction = 'asc') {
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const left = a[column]
    const right = b[column]
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor
    return String(left ?? '').localeCompare(String(right ?? ''), 'zh-CN') * factor
  })
}

export function filterTeamMatrix(rows, memberKey = 'all') {
  return memberKey === 'all' ? rows : rows.filter(row => row.memberKey === memberKey)
}

const csvCell = value => {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function teamMatrixCsv(rows) {
  const lines = [TEAM_MATRIX_COLUMNS.map(column => csvCell(column.label)).join(','),
    ...rows.map(row => TEAM_MATRIX_COLUMNS.map(column => csvCell(row[column.key])).join(','))]
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

export const formatMatrixNumber = value => Number.isFinite(value)
  ? new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value) : '—'

export const matrixPointSelector = key => `.team-matrix-chart [data-key="${key}"]`
export const matrixRowSelector = (key, mobile = false) => `${mobile ? '.team-matrix-cards' : '.team-matrix-table'} [data-team-matrix-row="${key}"]`
