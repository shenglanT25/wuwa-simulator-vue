import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { legacyHtml, legacySources } from './build/legacySource.js'
import { factorySource } from './build/factorySource.js'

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
  plugins: [legacyEngine(), vue(), viteSingleFile()],
})
