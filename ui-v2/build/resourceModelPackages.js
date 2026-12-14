// 统一资源模型 · 构建期生产包工具（B4，**Node 侧**）。
//
// ⚠ 本文件不得被浏览器/SSR 的模块图导入（它 import 编译器，里面的 `#!/usr/bin/env node` 与 node 内置
//   模块在 Vite 的 SSR transform 里会被当普通模块处理）。分工：
//   · 本文件（Node 工具）：编译 → 投影 → 序列化 → 写 `resourceModelPackagesData.js`（`--write`）或对拍（`--check`）；
//   · `resourceModelPackagesData.js`（**生成件**，纯 JS 字符串）：浏览器/SSR 只读它；
//   · `resourceModelRuntimeSource.js`：把生成件的文本内联进引擎工厂（浏览器不跑编译器）。
//
// 五条口径：
//   ① 编译器只在 Node 侧跑一次（vite 配置 / nodeFactory / 测试都一样：读生成件，不读编译器）；
//   ② **生产包全覆盖（B4）**：55 个角色包里凡是**有资源**的都出包，包内是该角色的**全部**资源本体
//      + 它们的 sources / consumers / stateWrites / passives / anomalies，外加 `migration.pilots[]`
//      （键、id、kind、旧规则下标、整包 sha256）留痕；同角色多资源共用一份包。
//      （B3 的 17 条 pilot 名单是「样板试接」；B4 扩到全库后不再维护名单，改由运行时逐资源准入。）
//   ③ **运行时视图瘦身**：浏览器只读 loader 真正校验/落账用到的字段，`why/note/legacy/noReaderWhy/
//      attribution` 与 `migration` 里的人类可读块**不进内联件**（完整包在编译产物与报告里，逐字可查）。
//      这既压体积，也让「哪些字段是契约」一眼可数 —— 改字段白名单 = 改契约，必须同步 loader 与测试。
//   ④ **等价性准入名单**：结构合规但基线对不上的资源在 `RESOURCE_MODEL_ADMISSION_DENY` 里点名，
//      投影时给资源盖 `admission:{status:'blocked', dimension, reason}`；运行时**拒绝接管**该资源
//      （fail-closed，按资源隔离），其余资源照常 —— 「未准入资源不得被 flag 开启」的构建期一半。
//   ⑤ 确定性：canonical JSON（对象键递归排序、数组保持生产序）⇒ 同一份 `data/` 两次生成逐字节相同；
//      生成件与现编投影不一致时 `--check`/C744 判红（生成件过期不可能悄悄进产物）。
//
// 用法：
//   node ui-v2/build/resourceModelPackages.js --write   # 重新生成 resourceModelPackagesData.js
//   node ui-v2/build/resourceModelPackages.js --check   # 只对拍（exit 1 = 生成件过期）
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { canonicalJson, compileModel } from '../../_scripts/resource-model-compile.mjs'

/**
 * 等价性准入 deny 名单（B4）：结构校验过得去、但与 legacy 基线对不上的资源在这里点名。
 * 判据只有一条：**flag on 的逐击/总伤与 legacy 不再逐位相同**（由 `_scripts/resource-model-runtime-verify.mjs`
 * 在全库基线上实测得出）。dimension 写清是哪个面（write/reader/unknown/target/window/equivalence）。
 * 每条必须带 reason（人话），不许写「先这样」。
 */
export const RESOURCE_MODEL_ADMISSION_DENY = [
  // 例：{ chr: '某角色', key: '某键', dimension: 'write', reason: '… 实测差异 …' }
]

const DENY_SET = new Set(RESOURCE_MODEL_ADMISSION_DENY.map((item) => `${item.chr}.${item.key}`))

export const DATA_FILE = 'resourceModelPackagesData.js'
/** 浏览器视图口径（改白名单 = 改契约，必须同步 loader 与测试）。 */
export const RUNTIME_VIEW = 'b4-runtime/1'
const WS = fileURLToPath(new URL('../../', import.meta.url))
const sha256 = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex')
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** 运行时视图：只留 loader 校验/落账真正读的字段（见文件头 ③）。 */
const RESOURCE_FIELDS = ['id', 'chr', 'key', 'label', 'kind', 'max', 'init', 'unlock', 'determinism', 'scope',
  'pool', 'readers', 'ui', 'stack', 'open', 'opens', 'close', 'refresh', 'form', 'admission',
  'engineGain', 'inputOnly', 'param']
const ENTRY_FIELDS = ['id', 'res', 'on', 'phase', 'when', 'gate', 'icd', 'anyChr', 'oncePerAction', 'legacyRule', 'amount',
  'mode', 'cap', 'clamp', 'op', 'role', 'value', 'target', 'targets', 'targetScoped', 'thisHit']
const PASSIVE_FIELDS = ['id', 'res', 'kind', 'zone', 'buffRef', 'scope', 'duration', 'thisHit', 'gate', 'min',
  'onlySkills', 'onlyTypes', 'skillType', 'elemType', 'effect', 'forChr', 'who', 'presence', 'per', 'value',
  'threshold', 'cmp', 'rule', 'legacyRule', 'enforcedBy']
const ANOMALY_FIELDS = ['id', 'res', 'kind', 'source', 'resolveBy', 'blockingRule', 'sigKeys', 'pinAllowed',
  'targetScoped', 'ui']

function pickFields(entry, fields) {
  const out = {}
  for (const key of fields) if (Object.prototype.hasOwnProperty.call(entry, key)) out[key] = entry[key]
  return out
}

/** 一角色一包（B4）：把该角色的全部资源投影进同一个包里（`migration.pilots[]` 逐资源一条）。
 *  包体只留该角色的资源与挂在它们身上的条目；每个 pilot 各留一份整包 sha256（同一角色同一份源包 ⇒ 同一 sha）。
 *  `admission` 只盖在 deny 名单里的资源上（其余资源由运行时逐条判）。 */
export function projectCharacterPackage(pkg, resourceKeys) {
  if (!isObj(pkg) || !isObj(pkg.bundle) || !Array.isArray(pkg.bundle.resources)) {
    throw new Error(`角色包投影失败（${pkg && pkg.chr}）：包体缺少 bundle.resources`)
  }
  const keys = resourceKeys.slice()
  const resList = keys.map((key) => {
    const res = pkg.bundle.resources.find((item) => item && item.key === key)
    if (!res) throw new Error(`角色包投影失败：${pkg.chr} 包里没有资源 ${key}`)
    return res
  })
  const ids = new Set(resList.map((res) => res.id))
  const pick = (list) => (Array.isArray(list) ? list.filter((item) => item && ids.has(item.res)) : [])
  const sourceSha = sha256(canonicalJson(pkg))
  const denyOf = (key) => RESOURCE_MODEL_ADMISSION_DENY.find((item) => `${item.chr}.${item.key}` === `${pkg.chr}.${key}`)
  return {
    format: pkg.format,
    chr: pkg.chr,
    scope: 'character',
    schemaVersion: pkg.schemaVersion,
    na: false,
    view: RUNTIME_VIEW,
    bundle: {
      resources: resList.map((res) => {
        const slim = pickFields(res, RESOURCE_FIELDS)
        const deny = denyOf(res.key)
        if (deny) slim.admission = { status: 'blocked', dimension: deny.dimension || 'equivalence', reason: deny.reason }
        return slim
      }),
      sources: pick(pkg.bundle.sources).map((entry) => pickFields(entry, ENTRY_FIELDS)),
      consumers: pick(pkg.bundle.consumers).map((entry) => pickFields(entry, ENTRY_FIELDS)),
      stateWrites: pick(pkg.bundle.stateWrites).map((entry) => pickFields(entry, ENTRY_FIELDS)),
      passives: pick(pkg.bundle.passives).map((entry) => pickFields(entry, PASSIVE_FIELDS)),
      anomalies: pick(pkg.bundle.anomalies).map((entry) => pickFields(entry, ANOMALY_FIELDS)),
    },
    migration: {
      pilots: resList.map((res) => ({
        key: res.key,
        rid: res.id,
        kind: res.kind,
        legacyRuleIndexes: res.legacy && Array.isArray(res.legacy.ruleIndexes) ? res.legacy.ruleIndexes.slice() : [],
        sourcePackageSha256: sourceSha,
        admission: DENY_SET.has(`${pkg.chr}.${res.key}`) ? 'blocked' : 'candidate',
      })),
    },
  }
}

/** 单 pilot 视图（探针/单元测试用）：一资源一包，`migration.pilot` 单条。 */
export function projectPilotPackage(pkg, key) {
  const one = projectCharacterPackage(pkg, [key])
  return {
    ...one,
    bundle: { ...one.bundle, resources: one.bundle.resources.slice() },
    migration: { pilot: { ...one.migration.pilots[0] } },
  }
}

/** 编译一次 → 全部生产包（确定性数组，顺序 = 编译器角色序；没有资源的角色不出包）。 */
export function resourceModelPackages({ ws = WS } = {}) {
  const compiled = compileModel({ ws })
  if (!compiled.ok) {
    const failed = compiled.gates.filter((gate) => !gate.ok).map((gate) => gate.name)
    throw new Error(`统一资源模型编译门槛未过（${failed.join('；')}）—— 生产包不能内联`)
  }
  const out = []
  for (const pkg of compiled.packages) {
    if (pkg.scope !== 'character') continue
    const keys = (pkg.bundle && Array.isArray(pkg.bundle.resources)) ? pkg.bundle.resources.map((res) => res.key) : []
    if (!keys.length) continue
    out.push(projectCharacterPackage(pkg, keys))
  }
  return out
}

/** 生成件正文（canonical JSON 文本；确定性由 canonicalJson + 生产序保证）。 */
export function resourceModelPackageText({ ws = WS } = {}) {
  return canonicalJson(resourceModelPackages({ ws }))
}

/** 注入进引擎工厂的源码片段：`var RESOURCE_MODEL_PACKAGES = JSON.parse("…");` */
export function resourceModelPackagesSource({ text } = {}) {
  const body = text ?? resourceModelPackageText()
  return `var RESOURCE_MODEL_PACKAGES = JSON.parse(${JSON.stringify(body)});`
}

/** 生成件的完整文件正文（纯 JS 字符串导出；不 import 任何东西 —— 浏览器/SSR 直接读）。 */
export function resourceModelPackagesDataFile({ text } = {}) {
  const body = text ?? resourceModelPackageText()
  return [
    '// 统一资源模型 · 构建期生产包（B4）——**生成件，不要手改**。',
    '//',
    '// 生成：node ui-v2/build/resourceModelPackages.js --write',
    '// 对拍：node ui-v2/build/resourceModelPackages.js --check（生成件与现编投影不一致即 exit 1）',
    '// 守门：_scripts/test-engine.mjs C744（跨进程逐字节 + 生成件 == 现编投影）、ui-v2/tests/resourceModelRuntime.test.js。',
    '//',
    '// 为什么是生成件而不是运行时编译：浏览器不跑编译器（编译器在 Node 侧，带 node 内置模块与 shebang）。',
    '// 为什么不会漂：文本是 canonical JSON（对象键排序、数组保生产序），同一份 data/ 两次生成逐字节相同。',
    '// 视图：' + RUNTIME_VIEW + '（只留 loader 校验/落账读的字段；完整包见 _scripts/resource-model-compile.mjs 产物）。',
    `export const RESOURCE_MODEL_PACKAGE_TEXT = ${JSON.stringify(body)};`,
    '',
  ].join('\n')
}

export function packagesDataPath({ ws = WS } = {}) {
  return path.join(ws, 'ui-v2', 'build', DATA_FILE)
}

/** 写生成件（只在内容真的不同时落盘，便于查看 diff）。 */
export function writePackagesData({ ws = WS } = {}) {
  const file = packagesDataPath({ ws })
  const text = resourceModelPackagesDataFile({ text: resourceModelPackageText({ ws }) })
  const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  if (before !== text) fs.writeFileSync(file, text, 'utf8')
  return { file, changed: before !== text, bytes: Buffer.byteLength(text, 'utf8') }
}

/** 对拍生成件与现编投影：返回差异明细（不写盘）。 */
export function checkPackagesData({ ws = WS } = {}) {
  const file = packagesDataPath({ ws })
  const expected = resourceModelPackagesDataFile({ text: resourceModelPackageText({ ws }) })
  const actual = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  return { file, ok: actual === expected, bytes: Buffer.byteLength(expected, 'utf8'), actualBytes: Buffer.byteLength(actual, 'utf8') }
}

function main(argv) {
  const args = argv.slice(2)
  const wsAt = args.indexOf('--ws')
  const ws = wsAt >= 0 ? args[wsAt + 1] : WS
  if (args.includes('--write')) {
    const out = writePackagesData({ ws })
    process.stdout.write(`[resource-model-packages] write ${out.file} changed=${out.changed} bytes=${out.bytes}\n`)
    return 0
  }
  const check = checkPackagesData({ ws })
  process.stdout.write(`[resource-model-packages] ${check.ok ? 'PASS' : 'FAIL'} ${check.file} bytes=${check.bytes}${check.ok ? '' : ` actual=${check.actualBytes}（跑 --write 重新生成）`}\n`)
  return check.ok ? 0 : 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv)
}