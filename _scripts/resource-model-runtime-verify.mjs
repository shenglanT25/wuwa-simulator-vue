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
 *   ③ `--admission --write/--check`：把同一份现算矩阵冻结到 `_scripts/resource-model-admission.json`；
 *      `--check` 逐项对拍，任何字段漂移都 exit 1。冻结策略固定为 264 supported / 0 blocked。
 *
 * 口径：两条跑的都是 ui-v2 生产桥 `src/engine/bridge.js`（= 浏览器同一份工厂源码 + 同一份内联包）；
 *   本脚本不复刻比较器，也不另建第二本账 —— 差异就是差异。
 *
 * 用法：
 *   node _scripts/resource-model-runtime-verify.mjs [--json] [--chars=A,B] [--limit=N] [--verbose]
 *   node _scripts/resource-model-runtime-verify.mjs --admission [--json]
 *   node _scripts/resource-model-runtime-verify.mjs --admission --write
 *   node _scripts/resource-model-runtime-verify.mjs --admission --check
 * 退出码：0 = 全绿（无可解释差异、准入 264/264、冻结件无漂移）；1 = 有差异 / 有未准入资源 / 冻结件漂移；2 = 用法或环境错误。
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { canonicalJson } from './resource-model-compile.mjs'
import { RESOURCE_MODEL_PACKAGE_TEXT } from '../ui-v2/build/resourceModelPackagesData.js'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ROT_DIR = path.join(WS, '_scripts', 'baseline', 'rotations')
const ADMISSION_FILE = path.join(WS, '_scripts', 'resource-model-admission.json')
const ADMISSION_FORMAT = 'ww-resource-model-admission/1'
const ADMISSION_POLICY = Object.freeze({ total: 264, supported: 264, blocked: 0 })
const argv = process.argv.slice(2)
let simulateAxis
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

const sha256Bytes = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex')
const sha256Text = (text) => sha256Bytes(Buffer.from(text, 'utf8'))

function fileFacts(rel) {
  const bytes = fs.readFileSync(path.join(WS, rel))
  return { file: rel, bytes: bytes.length, sha256: sha256Bytes(bytes) }
}

function sourceAnchor(rel, needle) {
  const text = fs.readFileSync(path.join(WS, rel), 'utf8')
  const lines = text.split(/\r?\n/)
  const line = lines.findIndex((item) => item.includes(needle))
  if (line < 0) throw new Error(`源码锚点不存在：${rel} → ${needle}`)
  return { file: rel, line: line + 1, needle }
}

function admissionPolicyProblems(summary) {
  const problems = []
  if (summary.total !== ADMISSION_POLICY.total) problems.push(`total ${summary.total} ≠ ${ADMISSION_POLICY.total}`)
  if (summary.supported !== ADMISSION_POLICY.supported) problems.push(`supported ${summary.supported} ≠ ${ADMISSION_POLICY.supported}`)
  if (summary.blocked !== ADMISSION_POLICY.blocked) problems.push(`blocked ${summary.blocked} ≠ ${ADMISSION_POLICY.blocked}`)
  return problems
}

function matrixDiffs(actual, expected, prefix = '', out = []) {
  if (out.length >= 40) return out
  if (Object.is(actual, expected)) return out
  const actualObj = actual !== null && typeof actual === 'object'
  const expectedObj = expected !== null && typeof expected === 'object'
  if (!actualObj || !expectedObj || Array.isArray(actual) !== Array.isArray(expected)) {
    out.push({ path: prefix || '$', actual, expected })
    return out
  }
  if (Array.isArray(actual)) {
    const n = Math.max(actual.length, expected.length)
    for (let i = 0; i < n && out.length < 40; i++) matrixDiffs(actual[i], expected[i], `${prefix}[${i}]`, out)
    return out
  }
  const keys = [...new Set([...Object.keys(actual), ...Object.keys(expected)])].sort()
  for (const key of keys) {
    if (out.length >= 40) break
    matrixDiffs(actual[key], expected[key], prefix ? `${prefix}.${key}` : key, out)
  }
  return out
}

function admissionRows(probe) {
  const inline = JSON.parse(RESOURCE_MODEL_PACKAGE_TEXT)
  const byChr = new Map(inline.map((pkg) => [pkg.chr, pkg]))
  return probe.resourceModelRuntime.packages
    .map((pack) => {
      const pkg = byChr.get(pack.chr)
      const pilot = pkg?.migration?.pilots?.find((item) => item.key === pack.key)
      const entriesOf = (name) => (pkg?.bundle?.[name] || [])
        .filter((entry) => entry.res === pack.rid)
        .map((entry) => entry.id)
        .sort()
      return {
        rid: pack.rid,
        chr: pack.chr,
        key: pack.key,
        kind: pack.kind,
        status: pack.admission ? pack.admission.status : 'unknown',
        dimensions: pack.admission ? pack.admission.dimensions : null,
        reasons: pack.admission ? pack.admission.reasons : [],
        packageSha256: pack.sha256 || pilot?.sourcePackageSha256 || '',
        sourceAnchors: {
          resource: `bundle.resources[key="${pack.key}"]`,
          legacyRules: pilot?.legacyRuleIndexes || [],
          sources: entriesOf('sources'),
          consumers: entriesOf('consumers'),
          stateWrites: entriesOf('stateWrites'),
        },
      }
    })
    .sort((a, b) => (a.rid < b.rid ? -1 : a.rid > b.rid ? 1 : 0))
}

export function buildAdmissionMatrix(probe) {
  return {
    format: ADMISSION_FORMAT,
    generatedBy: '_scripts/resource-model-runtime-verify.mjs --admission --write',
    policy: { ...ADMISSION_POLICY },
    source: {
      packages: fileFacts('ui-v2/build/resourceModelPackagesData.js'),
      runtime: fileFacts('ui-v2/build/resourceModelRuntimeSource.js'),
      adapter: fileFacts('_scripts/resource-model-adapter.mjs'),
      schema: fileFacts('_scripts/resource-model-schema.mjs'),
      data: fileFacts('data/机制-状态.js'),
      engine: fileFacts('鸣潮伤害模拟器.html'),
      generator: fileFacts('_scripts/resource-model-runtime-verify.mjs'),
      anchors: {
        defaultClosed: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'var RESOURCE_MODEL_RUNTIME_DEFAULT ='),
        amountInputs: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'function _rmAmountSpec('),
        openShapes: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'function _rmOpenSpecOf('),
        zeroWriteEvidence: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'function _rmParamReadByWrite('),
        refreshRole: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'var RESOURCE_MODEL_ROLES ='),
        ruleOrder: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'function _rmRuleKeyOrder('),
        admission: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'function _rmAdmissionOf('),
        admissionSummary: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'function _rmAdmissionSummary('),
        adapterAmount: sourceAnchor('_scripts/resource-model-adapter.mjs', 'function amountOf('),
        adapterKind: sourceAnchor('_scripts/resource-model-adapter.mjs', 'export function classifyKind('),
        adapterStateWrite: sourceAnchor('_scripts/resource-model-adapter.mjs', 'function stateWriteOf('),
        schemaAmountInputs: sourceAnchor('_scripts/resource-model-schema.mjs', 'function checkAmountInputs('),
        schemaFlagClear: sourceAnchor('_scripts/resource-model-schema.mjs', 'flag 资源只允许 mode="clear"'),
      },
    },
    summary: probe.resourceModelRuntime.admission,
    resources: admissionRows(probe),
  }
}

export function loadRotations() {
  const files = fs.readdirSync(ROT_DIR).filter((f) => f.endsWith('.json')).sort()
  const rotations = []
  for (const file of files) {
    const rot = JSON.parse(fs.readFileSync(path.join(ROT_DIR, file), 'utf8'))
    if (!rot || !Array.isArray(rot.rows) || !rot.rows.length) continue
    rotations.push({ file, id: rot.id || file.replace(/\.json$/, ''), rot })
  }
  return rotations
}

export function compareRotation(rot, resourceModel, simulate = simulateAxis) {
  const input = inputOfRotation(rot)
  const off = simulate({ ...input, resourceModelRuntime: 0 })
  const on = simulate({
    ...input,
    resourceModelRuntime: 1,
    ...(resourceModel === undefined ? {} : { resourceModel }),
  })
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
  return { ok: problems.length === 0, problems, off, on }
}

function runAdmissionFrozen(probe, mode) {
  const matrix = buildAdmissionMatrix(probe)
  const policyProblems = admissionPolicyProblems(matrix.summary)
  if (policyProblems.length) {
    process.stdout.write(`[admission] ${mode.toUpperCase()} FAIL：冻结策略不允许 ${policyProblems.join('；')}\n`)
    return 1
  }
  const expected = canonicalJson(matrix)
  const expectedSha = sha256Text(expected)
  if (mode === 'write') {
    const before = fs.existsSync(ADMISSION_FILE) ? fs.readFileSync(ADMISSION_FILE, 'utf8') : ''
    const changed = before !== expected
    if (changed) fs.writeFileSync(ADMISSION_FILE, expected, 'utf8')
    process.stdout.write(`[admission] write ${changed ? 'WROTE' : 'UNCHANGED'} ${ADMISSION_FILE} resources=${matrix.summary.total} supported=${matrix.summary.supported} blocked=${matrix.summary.blocked} sha256=${expectedSha}\n`)
    return 0
  }
  if (!fs.existsSync(ADMISSION_FILE)) {
    process.stdout.write(`[admission] CHECK FAIL：冻结件不存在 ${ADMISSION_FILE}（先跑 --admission --write）\n`)
    return 1
  }
  const actualText = fs.readFileSync(ADMISSION_FILE, 'utf8')
  if (actualText === expected) {
    process.stdout.write(`[admission] CHECK PASS ${ADMISSION_FILE} resources=${matrix.summary.total} supported=${matrix.summary.supported} blocked=${matrix.summary.blocked} sha256=${expectedSha}\n`)
    return 0
  }
  let actual
  try {
    actual = JSON.parse(actualText)
  } catch (error) {
    process.stdout.write(`[admission] CHECK FAIL：冻结件不是合法 JSON（${error.message}）\n`)
    return 1
  }
  const diffs = matrixDiffs(actual, matrix)
  process.stdout.write(`[admission] CHECK FAIL ${ADMISSION_FILE}（漂移 ${diffs.length} 处）\n`)
  for (const diff of diffs) {
    const show = (value) => {
      const text = JSON.stringify(value)
      return text && text.length > 240 ? `${text.slice(0, 237)}...` : text
    }
    process.stdout.write(`  ✗ ${diff.path}: actual=${show(diff.actual)} expected=${show(diff.expected)}\n`)
  }
  return 1
}

async function main() {
  const onlyChars = (argOf('chars', '') || '').split(',').filter(Boolean)
  const limit = Number(argOf('limit', '0')) || 0
  const frozenMode = has('write') ? 'write' : (has('check') ? 'check' : null)
  if (frozenMode && !has('admission')) {
    process.stdout.write('[res-runtime-verify] 用法错误：--write/--check 只能与 --admission 同用\n')
    return 2
  }
  if (has('write') && has('check')) {
    process.stdout.write('[res-runtime-verify] 用法错误：--write 与 --check 互斥\n')
    return 2
  }
  if (frozenMode && (onlyChars.length || limit)) {
    process.stdout.write('[res-runtime-verify] 用法错误：冻结准入矩阵必须覆盖全库，不能同时用 --chars/--limit\n')
    return 2
  }
  try {
    ;({ simulateAxis } = await import(new URL('../ui-v2/src/engine/bridge.js', import.meta.url).href))
  } catch (cause) {
    process.stdout.write(`[res-runtime-verify] 起不到 ui-v2 生产桥：${cause && cause.message}\n`)
    return 2
  }
  const rotations = loadRotations()
  const picked = rotations
    .filter((item) => !onlyChars.length || onlyChars.includes(item.rot.chr))
    .slice(0, limit || undefined)
  if (!picked.length) {
    process.stdout.write('[res-runtime-verify] 用法错误：--chars/--limit 选不到任何真轴\n')
    return 2
  }

  // 准入矩阵：一次 flag on 的读数（包里逐资源 admission）
  const probe = simulateAxis({ ...inputOfRotation(picked[0].rot), resourceModelRuntime: 1 })
  const admission = probe.resourceModelRuntime.admission

  if (has('admission')) {
    if (frozenMode) return runAdmissionFrozen(probe, frozenMode)
    const rows = admissionRows(probe)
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
    return admissionPolicyProblems(admission).length ? 1 : 0
  }

  const diffs = []
  let checked = 0
  for (const { id, rot } of picked) {
    const compared = compareRotation(rot)
    checked++
    if (!compared.ok) {
      const writers = compared.on.resourceModelRuntime.packages
        .filter((pack) => pack.writes > 0 || pack.steps > 0)
        .map((pack) => `${pack.rid}${pack.writes > 0 ? `(writes=${pack.writes})` : ''}`)
      diffs.push({ id, chr: rot.chr, chain: rot.chain, problems: compared.problems, writers, steps: compared.on.resourceModelRuntime.steps })
    } else if (has('verbose')) {
      process.stdout.write(`  ✓ ${id}（steps ${compared.on.resourceModelRuntime.steps}）\n`)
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
    const ok = diffs.length === 0 && admission.blocked === 0
    process.stdout.write(`结论：${ok ? '✓ 已准入资源与 legacy 逐位一致（flag off = flag on）' : '✗ 有差异或未准入资源 —— 对不上的资源必须进 RESOURCE_MODEL_ADMISSION_DENY'}\n`)
  }
  return diffs.length === 0 && admission.blocked === 0 ? 0 : 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => { process.exitCode = code }).catch((error) => {
    process.stdout.write(`[res-runtime-verify] ERR ${error && error.stack}\n`)
    process.exitCode = 2
  })
}
