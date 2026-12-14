// 局域网工作区适配器：与服务端 /api 通信，负责载入、去抖保存和轮询远端更新。
// 载入失败时进入 offline 并禁止上传，避免用本地空档覆盖另一端的方案。
const timeoutMs = 4000

export function createRemoteWorkspace({ base = '', fetchImpl = globalThis.fetch, debounce = 300, interval = 4000 } = {}) {
  let version = 0
  let saveTimer = null
  let pollTimer = null
  let stopped = false
  let pending = []
  let connection = 'unknown'
  let lastError = ''

  async function request(path, init = {}) {
    if (typeof fetchImpl !== 'function') throw new Error('当前环境不支持局域网同步')
    const response = await fetchImpl(base + path, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'application/json', ...init.headers },
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
      // 409 表示另一端已写入：带上远端版本，交给上层提示而不是覆盖。
      throw Object.assign(new Error(body.error || `局域网存档请求失败：HTTP ${response.status}`),
        { status: response.status, remoteVersion: Number(body.version) || null })
    }
    return body
  }

  function markOnline() {
    connection = 'online'
    lastError = ''
  }

  function markOffline(cause) {
    connection = 'offline'
    lastError = cause?.message ?? '局域网存档不可达'
  }

  async function load() {
    try {
      const saved = await request('/api/workspace')
      version = Number(saved.version) || 0
      markOnline()
      return saved
    } catch (cause) {
      markOffline(cause)
      throw cause
    }
  }

  async function push(text) {
    try {
      const saved = await request('/api/workspace', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: text, baseVersion: version }),
      })
      version = Number(saved.version) || version
      markOnline()
      return saved
    } catch (cause) {
      // 409 说明远端更新过，连接本身仍可用，保留 online 以便上层提示冲突。
      if (cause.status === 409) connection = 'online'
      else markOffline(cause)
      throw cause
    }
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

  // 手动保存跳过去抖，立即上传当前内容。
  function pushNow(text) {
    clearTimeout(saveTimer)
    const batch = pending
    pending = []
    const run = push(text)
    run.then(saved => batch.forEach(item => item.resolve(saved)),
      cause => batch.forEach(item => item.reject(cause)))
    return run
  }

  // 轮询只读版本号；发现更晚的版本再拉全文，避免每次全量传输。
  function watch(onChange) {
    stopped = false
    const tick = async () => {
      if (stopped) return
      try {
        const meta = await request('/api/meta')
        const latest = Number(meta.version) || 0
        if (connection === 'offline') markOnline()
        if (latest > version) {
          // 先记住版本，再通知载入，避免同一版本重复上报。
          version = latest
          onChange(latest)
        }
      } catch (cause) {
        markOffline(cause)
      }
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

  return {
    load, save, pushNow, watch, stop,
    get version() { return version },
    get connection() { return connection },
    get lastError() { return lastError },
  }
}