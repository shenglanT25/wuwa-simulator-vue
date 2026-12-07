import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export function stampPwaCacheVersion(htmlSource, swSource) {
  const version = createHash('sha256').update(htmlSource).digest('hex').slice(0, 12)
  const source = String(swSource)
  const pattern = /const CACHE_VERSION = '[^']*'/
  if (!pattern.test(source)) throw new Error('sw.js 缺少 CACHE_VERSION 声明')
  return { version, source: source.replace(pattern, `const CACHE_VERSION = '${version}'`) }
}

export function pwaCacheVersion() {
  return {
    name: 'pwa-cache-version',
    enforce: 'post',
    async writeBundle(options) {
      if (!options.dir) return
      const htmlPath = resolve(options.dir, 'index.html')
      const swPath = resolve(options.dir, 'sw.js')
      const [html, sw] = await Promise.all([readFile(htmlPath, 'utf8'), readFile(swPath, 'utf8')])
      await writeFile(swPath, stampPwaCacheVersion(html, sw).source)
    },
  }
}
