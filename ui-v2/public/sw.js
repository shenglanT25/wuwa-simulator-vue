const CACHE_PREFIX = 'ww-ui-v2-pwa-'
const CACHE_VERSION = 'v1'
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`
const INDEX_URL = new URL('./index.html', self.registration.scope).href
const OCR_URLS = [
  './ocr/worker.min.js',
  './ocr/chi_sim.traineddata.gz',
  './ocr/core/tesseract-core-lstm.wasm.js',
  './ocr/core/tesseract-core-lstm.wasm',
  './ocr/core/tesseract-core-simd-lstm.wasm.js',
  './ocr/core/tesseract-core-simd-lstm.wasm',
  './ocr/core/tesseract-core-relaxedsimd-lstm.wasm.js',
  './ocr/core/tesseract-core-relaxedsimd-lstm.wasm',
]
const PRECACHE_URLS = [
  INDEX_URL,
  ...['./manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', ...OCR_URLS]
    .map(path => new URL(path, self.registration.scope).href),
]

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    await cache.addAll(PRECACHE_URLS)
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.split('/').includes('api')) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME)
      try {
        const response = await fetch(request)
        if (response.ok) await cache.put(INDEX_URL, response.clone())
        return response
      } catch {
        return await cache.match(INDEX_URL)
          || new Response('离线缓存不可用，请联网打开一次。', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
      }
    })())
    return
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME)
    const cached = await cache.match(request)
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok && response.type === 'basic') await cache.put(request, response.clone())
    return response
  })())
})
