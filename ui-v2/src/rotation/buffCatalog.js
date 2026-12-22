import { formatSeconds } from './skillSegments.js'

const definitions = [
  ['normal', '常态攻击'],
  ['circuit', '共鸣回路'],
  ['innate', '固有技能'],
  ['skill', '共鸣技能'],
  ['liberation', '共鸣解放'],
  ['intro', '变奏'],
  ['outro', '延奏'],
  ['weapon', '武器'],
  ['chain', '共鸣链'],
  ['set', '声骸套装'],
  ['firstEcho', '首位声骸'],
  ['other', '被动／常驻'],
]
const order = new Map(definitions.map(([key], index) => [key, index]))
const typeKeys = {
  普攻: 'normal', 重击: 'normal', 常态攻击: 'normal',
  共鸣回路: 'circuit', 固有技能: 'innate', 共鸣技能: 'skill',
  共鸣解放: 'liberation', 变奏: 'intro', 延奏: 'outro', 声骸技能: 'firstEcho',
}

export function buffCategoryOf(buff) {
  let key = buff.sourceKind
  if (!key) {
    if (String(buff.id || '').startsWith('wp:')) key = 'weapon'
    else if (buff.chain) key = 'chain'
    else if (buff.setName) key = 'set'
    else if (buff.sourceSkill === 'q') key = 'firstEcho'
    else key = typeKeys[buff.sourceType] || 'other'
  }
  if (!order.has(key)) key = 'other'
  return { key, label: definitions[order.get(key)][1] }
}

export function collectBuffCategories(groups = {}, names = new Map()) {
  const categories = new Map()
  for (const entries of Object.values(groups ?? {})) {
    for (const buff of Array.isArray(entries) ? entries : []) {
      if (!buff?.id) continue
      const category = buffCategoryOf(buff)
      const owner = names.get(buff.sourceChr) || names.get(buff.who) || buff.who || buff.sourceChr || '角色'
      const key = `${category.key}:${owner}`
      if (!categories.has(key)) categories.set(key, { key, kind: category.key, owner, label: `${owner} · ${category.label}`, items: [] })
      categories.get(key).items.push(buff)
    }
  }
  return [...categories.values()].sort((left, right) =>
    (order.get(left.kind) - order.get(right.kind)) || left.owner.localeCompare(right.owner, 'zh-CN'))
}

const treeGroups = [
  { id: 'skills', label: '技能触发', kinds: ['normal', 'circuit', 'skill', 'liberation', 'intro', 'outro'] },
  { id: 'core', label: '固有／武器／共鸣链', kinds: ['innate', 'weapon', 'chain'] },
  { id: 'echo', label: '声骸套装／首位声骸', kinds: ['set', 'firstEcho'] },
]

export function collectBuffTree(groups = {}, members = [], names = new Map()) {
  const memberNodes = members.map(member => ({
    key: member.key,
    name: member.name,
    slot: member.slot,
    label: `${member.name}（${{ main: '主C', sub1: '副C1', sub2: '副C2' }[member.slot] || member.slot}）`,
    groups: treeGroups.map(group => ({ ...group, items: [] })),
  }))
  const unmatched = []
  for (const [sourceGroup, list] of Object.entries(groups ?? {})) {
    for (const buff of Array.isArray(list) ? list : []) {
      if (!buff?.id) continue
      const source = buff.sourceChr || buff.who || ''
      const member = memberNodes.find(node => [node.key, node.name].includes(source))
        || members.find(item => [item.key, item.name].includes(source))
      if (!member) { unmatched.push(buff); continue }
      const node = memberNodes.find(item => item.key === member.key)
      const category = buffCategoryOf(buff)
      let group = node.groups.find(item => item.kinds.includes(category.key))
      if (!group && /Weapon/.test(sourceGroup)) group = node.groups.find(item => item.id === 'core')
      if (!group && /Set/.test(sourceGroup)) group = node.groups.find(item => item.id === 'echo')
      if (!group) { unmatched.push(buff); continue }
      group.items.push({ ...buff, categoryKey: category.key, categoryLabel: `${node.name} · ${category.label}` })
    }
  }
  return { members: memberNodes, unmatched }
}

export function buffStatusView(buff) {
  if (buff.effect && buff.status === 'skill') return { key: 'skill', label: '本行独立效应吃到' }
  const views = {
    skill: { key: 'skill', label: '本技能吃到' },
    character: { key: 'character', label: '角色可享受，本技能未吃到' },
    red: { key: 'red', label: '角色未享受' },
    inactive: { key: 'inactive', label: '未触发／未生效' },
    unknown: { key: 'unknown', label: '无法确认' },
  }
  return views[buff.status] || views.unknown
}

export function buffTriggerText(buff, names = new Map()) {
  const rowIndex = Number.isInteger(buff.sourceRowIndex) ? buff.sourceRowIndex : buff.sourceRowIdx
  if (buff.triggerKind === 'skill' && Number.isInteger(rowIndex)) {
    const actor = names.get(buff.sourceChr) || buff.sourceChr || '角色未记录'
    const skill = buff.sourceSkillName || buff.sourceSkill || '技能未记录'
    const time = Number.isFinite(buff.triggerAt) ? ` · ${formatSeconds(buff.triggerAt)} 秒` : ''
    return `第 ${rowIndex + 1} 步 · ${actor} · ${skill}${time}`
  }
  return '被动触发／常驻规则'
}
