const extraLabels = {
  defIgnore: '无视防御%',
}

const escapeRegExp = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 只改展示：把 Buff 名称里的内部乘区键替换为玩家能懂的中文名。 */
export function buffDisplayName(name, zoneLabels = {}) {
  if (!name) return '名称未记录'
  const labels = { ...extraLabels, ...zoneLabels }
  const keys = Object.keys(labels).filter(key => key && labels[key] && labels[key] !== key)
    .sort((a, b) => b.length - a.length)
  let text = String(name)
  if (/^[A-Za-z][A-Za-z0-9_]*:[^\s]+$/.test(text) || /^[a-z][a-z0-9_]{5,}$/.test(text)) return 'Buff 名称未记录'
  for (const key of keys) {
    const pattern = new RegExp(`(^|[^A-Za-z0-9_])${escapeRegExp(key)}(?=$|[^A-Za-z0-9_])`, 'g')
    text = text.replace(pattern, `$1${labels[key]}`)
  }
  return text.replace(/\s{2,}/g, ' ').trim()
}
