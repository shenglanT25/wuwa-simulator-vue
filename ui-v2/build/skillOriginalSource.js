import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const cache = new URL('../../_scripts/_appfeng-cache/', import.meta.url)
const moduleId = 'virtual:skill-originals'
const resolvedId = `\0${moduleId}`

export function skillOriginalSource() {
  return {
    name: 'skill-originals',
    resolveId: id => id === moduleId ? resolvedId : undefined,
    load(id) {
      if (id !== resolvedId) return
      const directory = fileURLToPath(cache)
      this.addWatchFile(directory)
      const records = []
      for (const name of readdirSync(directory).filter(name => /^\d+\.json$/.test(name)).sort()) {
        const file = fileURLToPath(new URL(name, cache))
        this.addWatchFile(file)
        const character = JSON.parse(readFileSync(file, 'utf8'))
        if (!character.name || !Array.isArray(character.skill)) continue
        for (const skill of character.skill) {
          if (!skill.name || typeof skill.des !== 'string' || !skill.des.trim()) continue
          // 只去掉游戏富文本样式标签，不改正文、不把文本当作 HTML 渲染。
          const text = skill.des.replace(/<\/?(?:color|size|te)(?=[\s=>])[^>]*>/g, '')
          records.push([character.name, skill.name, skill.type, text])
        }
      }
      return `export default ${JSON.stringify(records)}`
    },
  }
}
