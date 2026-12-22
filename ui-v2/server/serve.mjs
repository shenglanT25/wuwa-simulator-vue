// 局域网同步服务：托管 dist 单文件成品，并提供工作区存档接口，供电脑与手机共用同一份数据。
// 用法：npm run serve [-- --port 8787]；构建产物缺失时先执行 npm run build。
import http from 'node:http'
import os from 'node:os'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createWorkspaceFile, maxWorkspaceBytes } from './workspaceFile.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const dataDir = process.env.WORKSPACE_DIR || path.join(root, '.workspace')
const workspace = createWorkspaceFile(dataDir)

const readPort = argv => {
  const index = argv.indexOf('--port')
  return Number(index >= 0 ? argv[index + 1] : process.env.PORT) || 8787
}
const port = readPort(process.argv)

function send(response, status, body, type = 'application/json; charset=utf-8') {
  const payload = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)
  response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' })
  response.end(payload)
}

async function readBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > maxWorkspaceBytes) throw Object.assign(new Error('请求体超过 2 MiB'), { status: 413 })
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function handleApi(request, response, url) {
  if (request.method === 'GET' && url.pathname === '/api/meta') {
    const { version, updatedAt } = await workspace.read()
    return send(response, 200, { version, updatedAt })
  }
  if (request.method === 'GET' && url.pathname === '/api/workspace') {
    const saved = await workspace.read()
    return send(response, 200, { ...saved, data: saved.data ?? null })
  }
  if (request.method === 'PUT' && url.pathname === '/api/workspace') {
    const body = JSON.parse(await readBody(request) || '{}')
    if (typeof body.data !== 'string') throw Object.assign(new Error('缺少 data 字段'), { status: 400 })
    const expected = Number.isInteger(body.baseVersion) ? body.baseVersion : null
    const result = await workspace.write(body.data, expected)
    return send(response, 200, result)
  }
  return send(response, 404, { error: '接口不存在' })
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

async function serveStatic(response, url, head) {
  const pathname = decodeURIComponent(url.pathname)
  const filePath = path.resolve(dist, '.' + pathname)
  if (filePath.startsWith(dist + path.sep) && existsSync(filePath)) {
    const body = await readFile(filePath).catch(() => null)
    if (body) {
      response.writeHead(200, { 'content-type': mimeTypes[path.extname(filePath)] || 'application/octet-stream', 'cache-control': 'no-cache' })
      response.end(head ? undefined : body)
      return
    }
  }
  const page = await readFile(path.join(dist, 'index.html')).catch(() => null)
  if (!page) return send(response, 503, '尚未构建：请先在 ui-v2 目录执行 npm run build', 'text/plain; charset=utf-8')
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' })
  response.end(head ? undefined : page)
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost')
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(request, response, url)
    return await serveStatic(response, url, request.method === 'HEAD')
  } catch (cause) {
    const status = cause.status ?? (cause instanceof SyntaxError ? 400 : 500)
    return send(response, status, cause.version ? { error: cause.message, version: cause.version } : { error: cause.message })
  }
})

if (!existsSync(dist)) {
  console.warn('提示：dist/index.html 不存在，浏览器访问会提示先执行 npm run build。')
}

const lanAddresses = Object.values(os.networkInterfaces()).flat()
  .filter(info => info && info.family === 'IPv4' && !info.internal).map(info => info.address)

server.listen(port, '0.0.0.0', () => {
  console.log(`本机访问：http://127.0.0.1:${port}`)
  for (const address of lanAddresses) console.log(`手机访问：http://${address}:${port}`)
  console.log(`工作区存档目录：${dataDir}`)
})