#!/usr/bin/env node
/**
 * resource-model-runtime-verify.mjs — B4 运行时准入的全库实测（只读生产件，不写 data/ 与基准）。
 *
 * 两个用途：
 *   ① `--baseline`（默认）：把 `_scripts/baseline/rotations` 里**每条有 rows 的真轴**跑两遍
 *      （flag 关 / flag 开），逐项对拍 `total / direct / effect / hits[].dmg / resourceStateLedger`。
 *      flag 关 = 旧路径；flag 开 = 统一资源模型接管**已准入**资源。两者必须逐位相同 ⇒
 *      「已准入资源与 legacy 一致」；对不上的资源必须进 `RESOURCE_MODEL_ADMISSION_DENY`（fail-closed）。
 *   ② `--admission`：只跑一次，打印逐资源准入矩阵（kind/写口/读者/unknown/target/window 六维 +
 *      supported/blocked 与原因），供报告与人工复核。
 *
 * 口径：两条跑的都是 ui-v2 生产桥 `src/engine/bridge.js`（= 浏览器同一份工厂源码 + 同一份内联包）；
 *   本脚本不复刻比较器，也不另建第二本账 —— 差异就是差异。
 *
 * 用法：
 *   node _scripts/resource-model-runtime-verify.mjs [--json] [--chars=A,B] [--limit=N] [--verbose]
 *   node _scripts/resource-model-runtime-verify.mjs --admission [--json]
 * 退出码：0 = 全绿（无可解释差异）；1 = 有差异 / 有未准入资源却仍在 diff；2 = 用法或环境错误。
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ROT_DIR = path.join(WS, '_scripts', 'baseline', 'rotations')
const argv = process.argv.slice(2)
const has = (name) => argv.includes('--' + name)
const argOf = (name, def = null) => {
  const hit = argv.find((item) => item.startsWith('--' + name + '='))
  return hit ? hit.slice(name.length + 3) : def
}

/** 真基准 rotation → simulateAxis 输入（与 ui-v2 测试同一份口径：只清「本行倍率/次数/消耗」三个手填字段）。 */
export function inputOfRotation(rot) {
  const rows = rot.rows.map((item) => ({ ...item, mult: null, times: 1, res: 0 }))
  const cardPanels = Object.fromEntries((rot.panels || []).map((panel) => [panel.chr, { spec: panel.spec }]))
  return {
    version: 1,
    team: { main: rot.chr, sub1: '', sub2: '' },
    rows,
    critMode: 'expect',
    axisInputs: {},
    ...(Object.keys(cardPanels).length ? { cardPanels, cardChain: { key: rot.chr, value: Number(rot.chain) || 0 } } : {}),
  }
}

const stripRuntime = (result) => {
  const copy = { ...result }
  delete copy.resourceModelRuntime
  return copy
}
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function firstDiffIndex(a, b) {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i
  return a.length === b.length ? -1 : n
}

async function main() {
  let simulateAxis
  try {
    ;({ simulateAxis } = await import(new URL('../ui-v2/src/engine/bridge.js', import.meta.url).href))
  } catch (cause) {
    process.stdout.write(`[res-runtime-verify] 起不到 ui-v2 生产桥：${cause && cause.message}\n`)
    return 2
  }
  const files = fs.readdirSync(ROT_DIR).filter((f) => f.endsWith('.json')).sort()
  const rotations = []
  for (const file of files) {
    const rot = JSON.parse(fs.readFileSync(path.join(ROT_DIR, file), 'utf8'))
    if (!rot || !Array.isArray(rot.rows) || !rot.rows.length) continue
    rotations.push({ file, id: rot.id || file.replace(/\.json$/, ''), rot })
  }
  const onlyChars = (argOf('chars', '') || '').split(',').filter(Boolean)
  const limit = Number(argOf('limit', '0')) || 0
  const picked = rotations
    .filter((item) => !onlyChars.length || onlyChars.includes(item.rot.chr))
    .slice(0, limit || undefined)

  // 准入矩阵：一次 flag on 的读数（包里逐资源 admission）
  const probe = simulateAxis({ ...inputOfRotation(picked[0].rot), resourceModelRuntime: 1 })
  const admission = probe.resourceModelRuntime.admission

  if (has('admission')) {
    const rows = probe.resourceModelRuntime.packages
      .map((pack) => ({
        rid: pack.rid, chr: pack.chr, key: pack.key, kind: pack.kind,
        status: pack.admission ? pack.admission.status : 'unknown',
        dimensions: pack.admission ? pack.admission.dimensions : null,
        reasons: pack.admission ? pack.admission.reasons : [],
      }))
      .sort((a, b) => (a.rid < b.rid ? -1 : a.rid > b.rid ? 1 : 0))
    if (has('json')) {
      process.stdout.write(JSON.stringify({ summary: admission, resources: rows }, null, 2) + '\n')
    } else {
      process.stdout.write(`[admission] 资源 ${admission.total}：supported ${admission.supported} / blocked ${admission.blocked}\n`)
      for (const name of Object.keys(admission.dimensions)) {
        const one = admission.dimensions[name]
        process.stdout.write(`  ${name.padEnd(9)} supported ${String(one.supported).padStart(3)}  blocked ${String(one.blocked).padStart(3)}  na ${String(one.na).padStart(3)}\n`)
      }
      for (const row of rows) {
        if (row.status === 'supported') continue
        const dims = row.dimensions ? Object.entries(row.dimensions).filter(([, v]) => v === 'blocked').map(([k]) => k).join('+') : '?'
        process.stdout.write(`  ✗ ${row.rid} [${row.kind}] blocked@${dims}：${row.reasons[0] ? row.reasons[0].msg : '(无原因)'}\n`)
      }
    }
    return 0
  }

  const diffs = []
  let checked = 0
  for (const { id, rot } of picked) {
    const input = inputOfRotation(rot)
    const off = simulateAxis({ ...input, resourceModelRuntime: 0 })
    const on = simulateAxis({ ...input, resourceModelRuntime: 1 })
    checked++
    const offHits = off.hits.map((hit) => hit.dmg)
    const onHits = on.hits.map((hit) => hit.dmg)
    const problems = []
    if (off.total !== on.total) problems.push(`total ${off.total} ≠ ${on.total}（Δ ${on.total - off.total}）`)
    if (off.direct !== on.direct) problems.push(`direct ${off.direct} ≠ ${on.direct}`)
    if (off.effect !== on.effect) problems.push(`effect ${off.effect} ≠ ${on.effect}`)
    if (!sameJson(offHits, onHits)) {
      const at = firstDiffIndex(offHits, onHits)
      problems.push(`hits[${at}] ${offHits[at]} ≠ ${onHits[at]}（长度 ${offHits.length}/${onHits.length}）`)
    }
    if (!sameJson(off.resourceStateLedger, on.resourceStateLedger)) {
      const a = off.resourceStateLedger
      const b = on.resourceStateLedger
      const at = firstDiffIndex(a.map((x) => JSON.stringify(x)), b.map((x) => JSON.stringify(x)))
      problems.push(`resourceStateLedger[${at}] 不同`)
    }
    if (!sameJson(stripRuntime(off), stripRuntime(on))) {
      const keys = Object.keys(stripRuntime(on)).filter((key) => !sameJson(stripRuntime(off)[key], stripRuntime(on)[key]))
      if (keys.length && !problems.length) problems.push(`结果其它字段不同：${keys.join(',')}`)
    }
    if (problems.length) {
      const writers = on.resourceModelRuntime.packages
        .filter((pack) => pack.writes > 0 || pack.steps > 0)
        .map((pack) => `${pack.rid}${pack.writes > 0 ? `(writes=${pack.writes})` : ''}`)
      diffs.push({ id, chr: rot.chr, chain: rot.chain, problems, writers, steps: on.resourceModelRuntime.steps })
    } else if (has('verbose')) {
      process.stdout.write(`  ✓ ${id}（steps ${on.resourceModelRuntime.steps}）\n`)
    }
  }

  const summary = {
    rotations: checked,
    diffs: diffs.length,
    flagged: diffs.map((item) => item.id),
    admission: { total: admission.total, supported: admission.supported, blocked: admission.blocked },
  }
  if (has('json')) process.stdout.write(JSON.stringify({ summary, diffs }, null, 2) + '\n')
  else {
    for (const item of diffs) {
      process.stdout.write(`✗ ${item.id}（${item.chr} c${item.chain}）：${item.problems.join('；')}\n  模型驱动：${item.writers.join(', ') || '(无)'}\n`)
    }
    process.stdout.write(`[res-runtime-verify] 轴 ${checked} 条 ｜ 与 legacy 逐位一致 ${checked - diffs.length} ｜ 差异 ${diffs.length} ｜ 准入 supported ${admission.supported}/${admission.total}\n`)
    process.stdout.write(`结论：${diffs.length === 0 ? '✓ 已准入资源与 legacy 逐位一致（flag off = flag on）' : '✗ 有差异 —— 对不上的资源必须进 RESOURCE_MODEL_ADMISSION_DENY'}\n`)
  }
  return diffs.length === 0 ? 0 : 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => { process.exitCode = code }).catch((error) => {
    process.stdout.write(`[res-runtime-verify] ERR ${error && error.stack}\n`)
    process.exitCode = 2
  })
}
