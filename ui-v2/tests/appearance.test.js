import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer } from './helpers/componentHost.js'
import {
  accentStorageKey,
  applyAccentColor,
  applyAtmosphere,
  applyDensity,
  applyTheme,
  defaultAccent,
  defaultAtmosphere,
  defaultDensity,
  defaultTheme,
  normalizeAccent,
  readAccentColor,
  readAtmosphere,
  readDensity,
  readTheme,
  saveAccentColor,
  saveAtmosphere,
  saveDensity,
  saveTheme,
} from '../src/layout/appearance.js'

function memoryStorage() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}

test('强调色只接受六位十六进制，非法值回落到默认色', () => {
  assert.equal(normalizeAccent('#12ABEF'), '#12abef')
  assert.equal(normalizeAccent('#abcdef'), '#abcdef')
  for (const value of [null, undefined, '', '#fff', 'red', '#1234567', '#gggggg']) {
    assert.equal(normalizeAccent(value), defaultAccent)
  }
})

test('强调色保存后可从同一存储恢复，坏档与写入失败安全回落', () => {
  const storage = memoryStorage()
  assert.equal(readAccentColor(storage), defaultAccent)
  assert.deepEqual(saveAccentColor('#7CC7FF', storage), { color: '#7cc7ff', saved: true })
  assert.equal(storage.getItem(accentStorageKey), '#7cc7ff')
  assert.equal(readAccentColor(storage), '#7cc7ff')

  storage.setItem(accentStorageKey, 'not-a-color')
  assert.equal(readAccentColor(storage), defaultAccent)
  assert.deepEqual(saveAccentColor('#fff', { setItem() { throw new Error('quota') } }), {
    color: defaultAccent,
    saved: false,
  })
  assert.equal(readAccentColor({ getItem() { throw new Error('blocked') } }), defaultAccent)
})

test('应用强调色复用现有 --accent 主题变量', () => {
  const values = new Map()
  const root = { style: { setProperty: (key, value) => values.set(key, value) } }
  assert.equal(applyAccentColor('#B7A2FF', root), '#b7a2ff')
  assert.equal(values.get('--accent'), '#b7a2ff')
  assert.equal(applyAccentColor('invalid', root), defaultAccent)
  assert.equal(values.get('--accent'), defaultAccent)
})

test('背景主题与界面密度可保存、恢复并对非法值回落', () => {
  const storage = memoryStorage()
  assert.equal(readTheme(storage), defaultTheme)
  assert.equal(readDensity(storage), defaultDensity)
  assert.deepEqual(saveTheme('forest', storage), { value: 'forest', saved: true })
  assert.deepEqual(saveDensity('compact', storage), { value: 'compact', saved: true })
  assert.equal(readTheme(storage), 'forest')
  assert.equal(readDensity(storage), 'compact')
  storage.setItem('ww-ui-v2-theme/1', 'bad')
  storage.setItem('ww-ui-v2-density/1', 'bad')
  assert.equal(readTheme(storage), defaultTheme)
  assert.equal(readDensity(storage), defaultDensity)
  const attrs = new Map()
  const root = { setAttribute: (key, value) => attrs.set(key, value) }
  assert.equal(applyTheme('ember', root), 'ember')
  assert.equal(applyDensity('compact', root), 'compact')
  assert.equal(attrs.get('data-theme'), 'ember')
  assert.equal(attrs.get('data-density'), 'compact')
  assert.equal(applyTheme('bad', root), defaultTheme)
  assert.equal(applyDensity('bad', root), defaultDensity)
})

test('背景氛围支持保存与回落，并写出 data-atmosphere', () => {
  const storage = memoryStorage()
  assert.equal(readAtmosphere(storage), defaultAtmosphere)
  assert.deepEqual(saveAtmosphere('aurora', storage), { value: 'aurora', saved: true })
  assert.equal(readAtmosphere(storage), 'aurora')
  storage.setItem('ww-ui-v2-atmosphere/1', 'bad')
  assert.equal(readAtmosphere(storage), defaultAtmosphere)
  const attrs = new Map()
  const root = { setAttribute: (key, value) => attrs.set(key, value) }
  assert.equal(applyAtmosphere('grid', root), 'grid')
  assert.equal(attrs.get('data-atmosphere'), 'grid')
  assert.equal(applyAtmosphere('bad', root), defaultAtmosphere)
})

test('外观入口在桌面和手机共用，提供预设、自定义颜色与保存反馈', async t => {
  const app = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.match(app, /<AppearanceControls\s*\/>/, '顶部应提供统一外观入口')
  const server = await componentServer(t)
  const { default: AppearanceControls } = await server.ssrLoadModule('/src/layout/AppearanceControls.vue.test-client.js')
  const html = await renderToString(createSSRApp(AppearanceControls))
  assert.match(html, /aria-haspopup="dialog"[^>]*>外观<\/button>/)
  assert.match(html, /aria-label="预设强调色"/)
  assert.match(html, /type="color"/)
  assert.match(html, /主题强调色/)
  assert.match(html, /恢复默认/)
  assert.match(html, /role="status"/)
  const component = readFileSync(new URL('../src/layout/AppearanceControls.vue', import.meta.url), 'utf8')
  assert.match(component, /readAccentColor\(\)/)
  assert.match(component, /saveAccentColor\(value\)/)
  assert.match(component, /applyAccentColor\(result\.color\)/)
  assert.match(component, /onMounted/)
})
