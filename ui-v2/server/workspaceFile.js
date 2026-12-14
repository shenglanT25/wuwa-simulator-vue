// 局域网工作区存档：workspace.json 保存当前工作区，history/ 保留最近的历史版本。
// 结构与前端 planFile.js 的 ww-ui-v2-workspace/1 一致，写入前用同一套校验拒绝坏档。
import { copyFile, mkdir, readFile, rename, readdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { readWorkspace } from '../src/plans/planFile.js'

export const maxWorkspaceBytes = 2 * 1024 * 1024
const keepHistory = 20

export function createWorkspaceFile(dir) {
  const file = join(dir, 'workspace.json')
  const historyDir = join(dir, 'history')
  let queue = Promise.resolve()

  async function read() {
    try {
      const raw = await readFile(file, 'utf8')
      const stored = JSON.parse(raw)
      // 存档被外部改坏时不能当成空工作区，否则一次保存就会覆盖原档。
      if (typeof stored?.data !== 'string') throw new Error('workspace.json 缺少 data 字段')
      readWorkspace(stored.data)
      return { version: Number(stored.version) || 0, updatedAt: stored.updatedAt ?? null, data: stored.data }
    } catch (cause) {
      if (cause.code === 'ENOENT') return { version: 0, updatedAt: null, data: null }
      throw cause
    }
  }

  async function pruneHistory() {
    const names = (await readdir(historyDir)).filter(name => name.endsWith('.json')).sort()
    for (const name of names.slice(0, Math.max(0, names.length - keepHistory))) {
      await unlink(join(historyDir, name)).catch(() => {})
    }
  }

  async function writeOnce(data, expectedVersion) {
    try {
      readWorkspace(data)
    } catch (cause) {
      throw Object.assign(new Error(`工作区存档格式错误：${cause.message}`), { status: 400 })
    }
    await mkdir(historyDir, { recursive: true })
    const current = await read()
    // baseVersion 对不上说明另一端已写入：拒绝本次保存，交给前端提示冲突。
    if (expectedVersion != null && expectedVersion !== current.version) {
      throw Object.assign(new Error('另一端已更新，保存已取消'), { status: 409, version: current.version })
    }
    if (current.data !== null) {
      await copyFile(file, join(historyDir, `${String(current.version).padStart(6, '0')}.json`)).catch(() => {})
      await pruneHistory()
    }
    const version = current.version + 1
    const updatedAt = new Date().toISOString()
    const tmp = `${file}.${process.pid}.tmp`
    await writeFile(tmp, JSON.stringify({ version, updatedAt, data }), 'utf8')
    await rename(tmp, file)
    return { version, updatedAt }
  }

  // 串行化写入，避免两端同时保存时 rename 交错。
  function write(data, expectedVersion = null) {
    if (typeof data !== 'string' || Buffer.byteLength(data) > maxWorkspaceBytes) {
      return Promise.reject(Object.assign(new Error('工作区存档超过 2 MiB'), { status: 413 }))
    }
    const run = queue.then(() => writeOnce(data, expectedVersion))
    queue = run.catch(() => {})
    return run
  }

  return { read, write }
}