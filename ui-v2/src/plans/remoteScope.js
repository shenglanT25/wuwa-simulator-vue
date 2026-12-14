// 局域网工作区只在本地/内网入口启用；GitHub Pages 等静态托管站点没有 /api/workspace，
// 不能反复请求后提示离线，也不应让用户误以为本机旧存档会随 Pages 同步。
export function shouldUseRemoteWorkspace(location = globalThis.location) {
  const protocol = location?.protocol ?? ''
  const host = String(location?.hostname ?? '').toLowerCase()
  if (!protocol.startsWith('http') || !host) return false
  if (host.endsWith('.github.io') || host.endsWith('.pages.dev') || host.endsWith('.netlify.app') || host.endsWith('.vercel.app')) return false
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') return true
  if (/^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true
  return false
}
