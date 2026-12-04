import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'

const projectRoot = fileURLToPath(new URL('../../', import.meta.url))
const moduleId = 'virtual:equipment-texts'
const resolvedId = `\0${moduleId}`

function readWindowData(relativePath) {
  const file = resolve(projectRoot, relativePath)
  const window = {}
  runInNewContext(readFileSync(file, 'utf8'), { window }, { filename: file })
  return window
}

function htmlToText(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function weaponDescription(weapon) {
  for (const module of weapon?.content?.modules ?? []) {
    for (const component of module.components ?? []) {
      if (component.title === '武器描述' && typeof component.content === 'string') {
        return htmlToText(component.content)
      }
    }
  }
  return ''
}

function setDescription(set) {
  const parts = []
  for (const [key, label] of [['p1', '1件'], ['p2', '2件'], ['p3', '3件'], ['p5', '5件']]) {
    const value = typeof set[key] === 'string' ? set[key].trim() : ''
    if (value && value !== '-') parts.push(`${label}：${value}`)
  }
  return parts.join('\n')
}

export function equipmentTextSource() {
  return {
    name: 'equipment-texts',
    resolveId: id => id === moduleId ? resolvedId : undefined,
    load(id) {
      if (id !== resolvedId) return
      const echoSetFile = resolve(projectRoot, 'data/声骸-套装.js')
      const firstEchoFile = resolve(projectRoot, 'data/声骸-首位.js')
      const weaponFile = process.env.WEAPON_WIKI_JSON
        || resolve(projectRoot, '../../001-game-ww/鸣潮Wiki数据/武器_Weapons.json')
      for (const file of [echoSetFile, firstEchoFile, weaponFile]) this.addWatchFile(file)

      const { DATA_ECHOES } = readWindowData('data/声骸-套装.js')
      const { DATA_ECHO_4C_DB, DATA_ECHO_3C_DB, DATA_ECHO_4C } = readWindowData('data/声骸-首位.js')
      const wiki = JSON.parse(readFileSync(weaponFile, 'utf8'))

      const sets = DATA_ECHOES.map(set => [set.id, set.name, setDescription(set)])
      const firstEchoes = new Map()
      // 当前 first4c 下拉会同时列出 4C 与 3C；4C 原文优先，旧摘要仅兜底。
      for (const entry of [...(DATA_ECHO_4C_DB ?? []), ...(DATA_ECHO_3C_DB ?? [])]) {
        if (entry.name && entry.desc && !firstEchoes.has(entry.name)) firstEchoes.set(entry.name, entry.desc)
      }
      for (const entry of Object.values(DATA_ECHO_4C ?? {})) {
        if (entry.name && entry.desc && !firstEchoes.has(entry.name)) firstEchoes.set(entry.name, entry.desc)
      }
      const weapons = Object.values(wiki).map(weapon => [weapon.name, weaponDescription(weapon)]).filter(([, text]) => text)

      return `export default ${JSON.stringify({ weapons, sets, firstEchoes: [...firstEchoes] })}`
    },
  }
}
