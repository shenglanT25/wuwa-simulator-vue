import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { legacyHtml, legacySources } from './build/legacySource.js'
import { factorySource } from './build/factorySource.js'
import { skillOriginalSource } from './build/skillOriginalSource.js'
import { equipmentTextSource } from './build/equipmentTextSource.js'
import { pwaCacheVersion } from './build/pwaCacheVersion.js'

const virtualId = '\0virtual:legacy-engine'

function legacyEngine() {
  return {
    name: 'legacy-engine',
    resolveId(id) {
      if (id === 'virtual:legacy-engine') return virtualId
    },
    load(id) {
      if (id !== virtualId) return
      const sources = legacySources()
      for (const file of [legacyHtml, ...sources.files]) this.addWatchFile(fileURLToPath(file))
      return `export default ${factorySource(sources)}`
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [legacyEngine(), skillOriginalSource(), equipmentTextSource(), vue(), viteSingleFile(), pwaCacheVersion()],
  // 开发服务器把存档接口转给 npm run serve，手机连开发版也能共用同一份工作区。
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
})
