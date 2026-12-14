import { NAME_PINYIN } from './namePinyin.js'

// 角色属性分组顺序与数据同源：`CHARS[key].elem` / `DATA_CHAR_DB[].elem` 的取值就是这六个（无「水/风」）。
const ELEMENT_ORDER = ['衍射', '气动', '导电', '热熔', '冷凝', '湮灭', '未知']
const MONSTER_COSTS = [1, 3, 4, null]

const nameOf = value => typeof value === 'string' ? value : value?.name ?? ''
const initialRank = initial => initial === '#' ? 27 : initial.charCodeAt(0) - 64

export function pinyinInitial(name) {
  return NAME_PINYIN[nameOf(name)]?.initial ?? '#'
}

// 先按首字母，再按完整拼音；同拼音返回 0，依赖原生稳定排序保留原顺序。
export function compareByName(a, b) {
  const leftName = nameOf(a)
  const rightName = nameOf(b)
  const leftInitial = pinyinInitial(leftName)
  const rightInitial = pinyinInitial(rightName)
  if (leftInitial !== rightInitial) return initialRank(leftInitial) - initialRank(rightInitial)
  if (leftInitial === '#') return 0
  const left = NAME_PINYIN[leftName].pinyin
  const right = NAME_PINYIN[rightName].pinyin
  return left < right ? -1 : left > right ? 1 : 0
}

export function groupByInitial(items, getName = nameOf) {
  const groups = new Map()
  for (const item of items) {
    const initial = pinyinInitial(getName(item))
    if (!groups.has(initial)) groups.set(initial, [])
    groups.get(initial).push(item)
  }
  return [...groups].map(([initial, values]) => ({ initial, items: values.sort(compareByName) }))
    .sort((a, b) => initialRank(a.initial) - initialRank(b.initial))
}

export function groupCharacters(characters) {
  const groups = new Map()
  for (const char of characters) {
    const declared = char.element || '未知'
    const element = ELEMENT_ORDER.includes(declared) ? declared : '未知'
    if (!groups.has(element)) groups.set(element, [])
    groups.get(element).push(char)
  }
  return ELEMENT_ORDER.filter(element => groups.has(element)).map(element => ({
    element,
    items: groups.get(element).sort(compareByName),
  }))
}

export function groupMonsters(monsters) {
  const groups = new Map()
  for (const monster of monsters) {
    const cost = MONSTER_COSTS.includes(Number(monster.cost)) ? Number(monster.cost) : null
    if (!groups.has(cost)) groups.set(cost, [])
    groups.get(cost).push(monster)
  }
  return MONSTER_COSTS.filter(cost => groups.has(cost)).map(cost => ({
    cost,
    label: cost === null ? 'Cost 未知' : `${cost}C`,
    items: groups.get(cost).sort(compareByName),
  }))
}
