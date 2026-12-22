import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../..')
const cacheDir = resolve(repo, '_scripts/_appfeng-cache')
const out = resolve(here, '../src/analysis/skillCodexData.js')
const wanted = ['常态攻击', '共鸣技能', '共鸣解放', '共鸣回路', '固有技能']
const records = new Map()
for (const file of readdirSync(cacheDir)) {
  if (!file.endsWith('.json')) continue
  const data = JSON.parse(readFileSync(resolve(cacheDir, file), 'utf8'))
  if (!data?.name) continue
  const record = {
    name: data.name,
    skills: Object.fromEntries(wanted.map(type => [type,
      (data.skill ?? []).filter(item => item.type === type).map(item => ({ name: item.name || '', text: item.des || '' }))])),
    chains: (data.mingzuo ?? []).map((item, index) => ({ index: index + 1, name: item.name || '', text: item.des || item.t || '' })),
  }
  const score = JSON.stringify(record).length
  const previous = records.get(record.name)
  if (!previous || score > previous.score) records.set(record.name, { score, record })
}
const entries = [...records.values()].map(item => item.record)
const source = `// 由 ui-v2/scripts/build-skill-codex.mjs 从 _scripts/_appfeng-cache 生成；只读技能/共鸣链文本。\nexport const skillCodexCharacters = ${JSON.stringify(Object.fromEntries(entries.map(item => [item.name, item])), null, 0)}\n`
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, source)
console.log(`wrote ${entries.length} characters, ${source.length} chars -> ${out}`)
