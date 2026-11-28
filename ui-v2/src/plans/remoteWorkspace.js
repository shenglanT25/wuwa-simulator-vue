// 局域网工作区适配器：与服务端 /api 通信，负责载入、去抖保存和轮询远端更新。
// 服务不可用时由调用方回退到浏览器本地存储，离线单文件不受影响。
const timeoutMs = 3000

export function createRemoteWorkspace({ base = '', fetchImpl = globalThis.fetch, debounce = 300, interval = 4000 } = {}) {
  let version = 0
  let saveTimer = null
  let pollTimer = null
  let stopped = false
  let pending = []

  async function request(path, init = {}) {
    if (typeof fetchImpl !== 'function') throw new Error('当前环境不支持局域网同步')
    const response = await fetchImpl(base + path, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'application/json', ...init.headers },
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || `局域网存档请求失败：HTTP ${response.status}`)
    return body
  }

  async function load() {
    const saved = await request('/api/workspace')
    version = Number(saved.version) || 0
    return saved
  }

  async function push(text) {
    const saved = await request('/api/workspace', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: text }),
    })
    version = Number(saved.version) || version
    return saved
  }

  function save(text) {
    if (stopped) return Promise.resolve(null)
    clearTimeout(saveTimer)
    return new Promise((resolve, reject) => {
      // 去抖期间被合并的调用共用同一次写入结果，避免悬空的 Promise。
      pending.push({ resolve, reject })
      saveTimer = setTimeout(() => {
        const batch = pending
        pending = []
        push(text).then(saved => batch.forEach(item => item.resolve(saved)),
          cause => batch.forEach(item => item.reject(cause)))
      }, debounce)
    })
  }

  // 轮询只读版本号；发现更晚的版本再拉全文，避免每次全量传输。
  function watch(onChange) {
    stopped = false
    const tick = async () => {
      if (stopped) return
      try {
        const meta = await request('/api/meta')
        const latest = Number(meta.version) || 0
        if (latest > version) {
          // 先记住版本，再通知载入，避免同一版本重复上报。
          version = latest
          onChange(latest)
        }
      } catch { /* 服务暂时不可达时保持本地编辑，下一轮再试 */ }
      if (!stopped) pollTimer = setTimeout(tick, interval)
    }
    tick()
  }

  function stop() {
    stopped = true
    clearTimeout(saveTimer)
    clearTimeout(pollTimer)
    for (const item of pending) item.resolve(null)
    pending = []
  }

  return { load, save, watch, stop, get version() { return version } }
}