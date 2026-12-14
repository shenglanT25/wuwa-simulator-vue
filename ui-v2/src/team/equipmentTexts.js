import records from 'virtual:equipment-texts'

const weapons = new Map(records.weapons)
const sets = new Map(records.sets.map(([id, name, text]) => [id, { name, text }]))
const firstEchoes = new Map(records.firstEchoes)

// 名称按当前下拉的实际值精确匹配：武器用 weaponName，首位声骸用 first4c。
// Wiki 快照未收录的条目返回 null，由界面明确提示，不用近似名称顶替。
export function weaponTextOf(name) {
  return name ? weapons.get(name) ?? null : null
}

export function setTextOf(id) {
  return sets.get(id) ?? null
}

export function firstEchoTextOf(name) {
  return name ? firstEchoes.get(name) ?? null : null
}
