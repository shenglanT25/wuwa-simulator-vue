import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { registerPwa, supportsPwa } from '../src/pwa.js'
import { stampPwaCacheVersion } from '../build/pwaCacheVersion.js'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import vue from '@vitejs/plugin-vue'
import { h } from 'vue'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

function fakePwa({ protocol = 'https:', hostname = 'user.github.io', waiting = null } = {}) {
  const listeners = new Map()
  const win = new EventTarget()
  win.location = { protocol, hostname, reloadCount: 0, reload() { this.reloadCount++ } }
  const registration = {
    waiting,
    installing: null,
    listeners,
    addEventListener(type, fn) { listeners.set(type, fn) },
  }
  const serviceWorker = new EventTarget()
  serviceWorker.controller = waiting ? {} : null
  serviceWorker.registerCalls = []
  serviceWorker.register = async (...args) => {
    serviceWorker.registerCalls.push(args)
    return registration
  }
  serviceWorker.ready = Promise.resolve(registration)
  win.navigator = { serviceWorker }
  return { win, serviceWorker, registration }
}

test('PWA 仅在 HTTP(S)/localhost 且支持 Service Worker 时注册，file:// 静默返回', async () => {
  assert.equal(supportsPwa(fakePwa().win), true)
  assert.equal(supportsPwa(fakePwa({ hostname: 'localhost' }).win), true)
  assert.equal(supportsPwa(fakePwa({ hostname: '127.0.0.1' }).win), true)
  assert.equal(supportsPwa(fakePwa({ protocol: 'file:' }).win), false)
  const fileEnv = fakePwa({ protocol: 'file:' })
  let errors = 0
  assert.equal(await registerPwa({ win: fileEnv.win, onError: () => errors++ }), null)
  assert.equal(fileEnv.serviceWorker.registerCalls.length, 0)
  assert.equal(errors, 0)
})

test('注册使用相对 SW 路径，安装提示只消费一次且安装后清除', async () => {
  const env = fakePwa()
  const prompts = []
  let choices = 0
  const controller = await registerPwa({ win: env.win, onInstallPrompt: event => prompts.push(event) })
  assert.deepEqual(env.serviceWorker.registerCalls, [['./sw.js', { scope: './' }]])
  const event = new Event('beforeinstallprompt', { cancelable: true })
  event.prompt = async () => { choices++ }
  event.userChoice = Promise.resolve({ outcome: 'accepted' })
  env.win.dispatchEvent(event)
  assert.equal(event.defaultPrevented, true)
  assert.equal(prompts.length, 1)
  assert.equal(await controller.install(), true)
  assert.equal(choices, 1)
  assert.equal(prompts.at(-1), null)
  assert.equal(await controller.install(), false)
  controller.dispose()
})

test('waiting 版本经 SKIP_WAITING 激活，只有请求更新后的 controllerchange 才刷新', async () => {
  const messages = []
  const waiting = { state: 'installed', addEventListener() {}, postMessage: message => messages.push(message) }
  const env = fakePwa({ waiting })
  const updates = []
  let reloads = 0
  env.win.location.reload = () => { reloads++ }
  const controller = await registerPwa({ win: env.win, onUpdateReady: value => updates.push(value) })
  assert.equal(updates.at(-1), env.registration)
  env.serviceWorker.controller = null
  env.serviceWorker.dispatchEvent(new Event('controllerchange'))
  assert.equal(reloads, 0, '首次 claim 不刷新页面')
  await controller.update()
  assert.deepEqual(messages, [{ type: 'SKIP_WAITING' }])
  assert.equal(reloads, 0)
  env.serviceWorker.controller = {}
  env.serviceWorker.dispatchEvent(new Event('controllerchange'))
  assert.equal(reloads, 1)
  env.win.dispatchEvent(new Event('appinstalled'))
  assert.equal(updates.at(-1), null)
  controller.dispose()
})

test('新安装 worker 转为 waiting 时报告更新；注册失败可展示且仍返回 null', async () => {
  const env = fakePwa()
  const updates = []
  const controller = await registerPwa({ win: env.win, onUpdateReady: value => updates.push(value) })
  const worker = new EventTarget()
  worker.state = 'installing'
  env.registration.installing = worker
  env.registration.listeners.get('updatefound')()
  env.serviceWorker.controller = {}
  worker.state = 'installed'
  worker.dispatchEvent(new Event('statechange'))
  assert.equal(updates.at(-1), env.registration)
  controller.dispose()

  const failed = fakePwa()
  failed.serviceWorker.register = async () => { throw new Error('blocked') }
  const errors = []
  assert.equal(await registerPwa({ win: failed.win, onError: error => errors.push(error.message) }), null)
  assert.deepEqual(errors, ['blocked'])
})

function fakeServiceWorker() {
  const handlers = new Map()
  const stores = new Map()
  const fetched = []
  let failFetch = false
  const response = (body, ok = true) => ({ ok, clone() { return response(body, ok) } })
  const cache = {
    async addAll(urls) { for (const url of urls) stores.set(url, await context.fetch(url)) },
    async put(key, value) { stores.set(typeof key === 'string' ? key : key.url, value) },
    async match(key) { return stores.get(typeof key === 'string' ? key : key.url) },
  }
  const context = {
    URL,
    Response,
    caches: {
      async open() { return cache },
      async keys() { return [...stores.keys()] },
      async delete(name) { return stores.delete(name) },
    },
    fetch: async request => {
      fetched.push(request)
      if (failFetch) throw new Error('offline')
      return response(`network:${request.url || request}`)
    },
    self: {
      registration: { scope: 'https://user.github.io/repo/' },
      location: { origin: 'https://user.github.io' },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
      addEventListener: (type, fn) => handlers.set(type, fn),
    },
  }
  vm.runInNewContext(read('public/sw.js'), context)
  return {
    context, cache, stores, fetched,
    fail() { failFetch = true },
    async dispatch(type, event = {}) {
      const waits = []
      const responses = []
      handlers.get(type)({ ...event, waitUntil: value => waits.push(value), respondWith: value => responses.push(value) })
      await Promise.all(waits)
      return Promise.all(responses)
    },
  }
}

test('Service Worker 按 scope 预缓存页面与离线 OCR 资源，activate 清旧缓存并 claim', async () => {
  const sw = fakeServiceWorker()
  await sw.dispatch('install')
  const expected = [
    'https://user.github.io/repo/index.html',
    'https://user.github.io/repo/manifest.webmanifest',
    'https://user.github.io/repo/icons/icon-192.png',
    'https://user.github.io/repo/icons/icon-512.png',
    'https://user.github.io/repo/ocr/worker.min.js',
    'https://user.github.io/repo/ocr/chi_sim.traineddata.gz',
    'https://user.github.io/repo/ocr/core/tesseract-core-lstm.wasm.js',
    'https://user.github.io/repo/ocr/core/tesseract-core-lstm.wasm',
    'https://user.github.io/repo/ocr/core/tesseract-core-simd-lstm.wasm.js',
    'https://user.github.io/repo/ocr/core/tesseract-core-simd-lstm.wasm',
    'https://user.github.io/repo/ocr/core/tesseract-core-relaxedsimd-lstm.wasm.js',
    'https://user.github.io/repo/ocr/core/tesseract-core-relaxedsimd-lstm.wasm',
  ]
  assert.deepEqual([...sw.stores.keys()], expected)
  await sw.cache.put('ww-ui-v2-pwa-v0', {})
  await sw.dispatch('activate')
  assert.equal(sw.stores.has('ww-ui-v2-pwa-v0'), false)
  assert.deepEqual(sw.fetched, expected)
})

test('导航 network-first 且离线回退 index，静态资源 cache-first，API 不拦截', async () => {
  const sw = fakeServiceWorker()
  await sw.dispatch('install')
  const index = 'https://user.github.io/repo/index.html'
  const asset = 'https://user.github.io/repo/icons/icon-192.png'
  const nav = await sw.dispatch('fetch', { request: { url: index, method: 'GET', mode: 'navigate' } })
  assert.equal(await nav[0].clone().ok, true)
  sw.fail()
  const offline = await sw.dispatch('fetch', { request: { url: index, method: 'GET', mode: 'navigate' } })
  assert.equal(await offline[0].clone().ok, true)

  const first = await sw.dispatch('fetch', { request: { url: asset, method: 'GET', mode: 'cors' } })
  const count = sw.fetched.length
  const second = await sw.dispatch('fetch', { request: { url: asset, method: 'GET', mode: 'cors' } })
  assert.equal(first[0], second[0])
  assert.equal(sw.fetched.length, count)
  assert.deepEqual(await sw.dispatch('fetch', { request: { url: 'https://user.github.io/repo/api/workspace', method: 'GET' } }), [])
})

test('构建按最终页面哈希写入缓存版本，页面变化即产生新 SW', () => {
  const sw = read('public/sw.js')
  const first = stampPwaCacheVersion('<html>v1</html>', sw)
  const second = stampPwaCacheVersion('<html>v2</html>', sw)
  assert.match(first.version, /^[a-f0-9]{12}$/)
  assert.notEqual(first.version, second.version)
  assert.match(first.source, new RegExp(`CACHE_VERSION = '${first.version}'`))
  assert.equal(first.source.replace(`CACHE_VERSION = '${first.version}'`, "CACHE_VERSION = 'v1'"), sw)
  assert.match(read('vite.config.js'), /pwaCacheVersion\(\)/)
})

test('PWA 静态契约：manifest、HTML meta、相对路径、非官方图标且无外链资源', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'))
  assert.equal(manifest.name, '鸣潮伤害模拟器')
  assert.equal(manifest.short_name, '鸣潮模拟器')
  assert.equal(manifest.start_url, './')
  assert.equal(manifest.scope, './')
  assert.equal(manifest.display, 'standalone')
  assert.ok(manifest.theme_color)
  assert.ok(manifest.background_color)
  assert.deepEqual(manifest.icons.map(icon => icon.sizes), ['192x192', '512x512'])
  for (const icon of manifest.icons) {
    assert.equal(icon.src, icon.sizes === '192x192' ? './icons/icon-192.png' : './icons/icon-512.png')
    const png = readFileSync(new URL(`../public/${icon.src}`, import.meta.url))
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
    assert.equal(png.readUInt32BE(16), Number(icon.sizes.split('x')[0]))
    assert.equal(png.readUInt32BE(20), Number(icon.sizes.split('x')[1]))
  }
  const html = read('index.html')
  assert.match(html, /<link rel="manifest" href="\.\/manifest\.webmanifest">/)
  assert.match(html, /name="theme-color" content="#102a2e"/)
  assert.match(html, /apple-mobile-web-app-capable/)
  assert.match(html, /apple-touch-icon" href="\.\/icons\/icon-192\.png"/)
  assert.match(read('vite.config.js'), /base: '\.\/'/)
  assert.match(read('src/pwa.js'), /register\('\.\/sw\.js', \{ scope: '\.\/' \}\)/)
  assert.match(read('src/App.vue'), /<PwaControls/)
  assert.match(read('public/sw.js'), /CACHE_VERSION = 'v1'/)
  assert.match(read('public/sw.js'), /SKIP_WAITING/)
  assert.match(read('public/sw.js'), /clients\.claim\(\)/)
  assert.doesNotMatch(html + read('public/manifest.webmanifest') + read('public/sw.js'), /https?:\/\//)
})

test('Pages 工作流使用 Node 20、ui-v2 锁文件安装构建并上传 dist', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/deploy-pages.yml', import.meta.url), 'utf8')
  assert.match(workflow, /node-version: 20/)
  assert.match(workflow, /working-directory: ui-v2/)
  assert.match(workflow, /cache-dependency-path: ui-v2\/package-lock\.json/)
  assert.match(workflow, /run: npm ci/)
  assert.match(workflow, /run: npm run build/)
  assert.match(workflow, /path: ui-v2\/dist/)
  assert.match(workflow, /uses: actions\/deploy-pages@v4/)
})

test('PwaControls 仅在能力可用时显示按钮，并防止重复提交', async t => {
  const server = await componentServer(t, { configFile: false, plugins: [vue()] })
  const { default: PwaControls } = await server.ssrLoadModule('/src/pwa/PwaControls.vue.test-client.js')
  let calls = 0
  let errors = 0
  const events = []
  const find = mountComponent(t, {
    setup() {
      return () => h(PwaControls, {
        canInstall: true, updateReady: true,
        install: async () => { calls++ }, update: async () => { calls++ },
        onInstalled: () => events.push('installed'), onUpdated: () => events.push('updated'),
        onError: () => { errors++ },
      })
    },
  })
  const buttons = []
  const collect = node => {
    if (node.tag === 'button') buttons.push(node)
    node.children.forEach(collect)
  }
  const root = find(node => node.tag === 'root')
  collect(root)
  assert.deepEqual(buttons.map(button => button.text), ['添加到桌面', '发现新版本，立即更新'])
  const firstRun = buttons[0].props.onClick()
  const secondRun = buttons[0].props.onClick()
  await Promise.all([firstRun, secondRun])
  assert.equal(calls, 1)
  assert.deepEqual(events, ['installed'])
  assert.equal(errors, 0)
})
