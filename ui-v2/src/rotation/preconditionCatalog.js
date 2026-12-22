export const PRECONDITION_GROUPS = Object.freeze([
  { id: 'self', label: '角色状态与资源（释放前）', terms: ['自身生命', '念意', '普攻叠层', '雪锈', '决意', '彤华', '加麻加辣', '杀戮武装', '狮子奋迅', '月相流转', '小孩子才做选择', '山河水境额外伤害', '烟岚攻击提升'] },
  { id: 'target', label: '目标状态（释放前）', terms: ['目标生命', '缚罪标记', '朱蚀之刻', '解离'] },
  { id: 'action', label: '主动触发与条件门', terms: ['天籁', '荷蓑出林', '闪避反击'] },
])

const groupOf = new Map(PRECONDITION_GROUPS.flatMap(group => group.terms.map(term => [term, group.id])))

export function preconditionGroupOf(term) {
  return groupOf.get(term) || 'self'
}

export function parseConditionText(text) {
  return String(text ?? '').split(/[;；,，、\s]+/).filter(Boolean).map(token => {
    const match = token.match(/^([^=<>:=：]+?)(?:>=|<=|==|>|<|=|：|:)(-?\d+(?:\.\d+)?)$/)
    return match ? { key: match[1], value: match[2], token } : { key: null, value: null, token }
  })
}

export function conditionTextOf(row, draft = {}) {
  if (Object.hasOwn(draft, 'cond')) return String(draft.cond ?? '')
  return Object.entries(row.cond ?? {}).map(([key, value]) => `${key}=${value}`).join(' ')
}

export function setConditionValue(text, key, value) {
  const rows = parseConditionText(text).filter(row => row.key !== key)
  if (value !== '' && value != null) rows.push({ key, value: String(value), token: `${key}=${value}` })
  return rows.map(row => row.token).join(' ')
}

export function removeConditionValue(text, key) {
  return parseConditionText(text).filter(row => row.key !== key).map(row => row.token).join(' ')
}

export function conditionEntries(settings, row, draft = {}) {
  const text = conditionTextOf(row, draft)
  const stored = new Map(parseConditionText(text).filter(row => row.key).map(row => [row.key, row.value]))
  const keys = [...new Set([...(settings.conditionKeys ?? []), ...stored.keys()])]
  return keys.map(key => {
    const term = settings.conditionTerms?.[key] ?? {}
    return {
      key,
      label: term.label || key,
      unit: term.unit || '',
      hint: term.hint || '',
      deprecated: term._deprecated === true,
      value: stored.get(key) ?? '',
      group: preconditionGroupOf(key),
    }
  })
}
