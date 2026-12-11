// 统一资源模型 · 构建期 pilot 包工具（B3，**Node 侧**）。
//
// ⚠ 本文件不得被浏览器/SSR 的模块图导入（它 import 编译器，里面的 `#!/usr/bin/env node` 与 node 内置
//   模块在 Vite 的 SSR transform 里会被当普通模块处理）。分工：
//   · 本文件（Node 工具）：编译 → 投影 → 序列化 → 写 `resourceModelPackagesData.js`（`--write`）或对拍（`--check`）；
//   · `resourceModelPackagesData.js`（**生成件**，纯 JS 字符串）：浏览器/SSR 只读它；
//   · `resourceModelRuntimeSource.js`：把生成件的文本内联进引擎工厂（浏览器不跑编译器）。
//
// 三条口径：
//   ① 编译器只在 Node 侧跑一次（vite 配置 / nodeFactory / 测试都一样：读生成件，不读编译器）；
//   ② 内联的只是**投影**：**一角色一个包**（B3：多 pilot 单包多资源），包内是该角色全部 pilot 资源本体
//      + 它们的 sources / consumers / stateWrites / passives / anomalies，外加 `migration.pilots[]`
//      （键、id、旧规则下标、整包 sha256）留痕；同角色多资源共用一份包 = 不再一资源一包；
//   ③ 确定性：canonical JSON（对象键递归排序、数组保持生产序）⇒ 同一份 `data/` 两次生成逐字节相同；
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
 * pilot 名单（一行一个资源；**同一角色可以有多行** = B2c 的「一角色多 pilot」）。
 * 入选条件（三条同时成立，见 `_work/dmg-res-runtime-b3.md` §3）：
 *   ① 主库已有声明（`DATA_STATES[chr].res` 或 `.stack`），不是本批新造；
 *   ② baseline 有覆盖（`_scripts/baseline/rotations` 里有对应链数的真 rotation；纯读者样例可用 test 轴）；
 *   ③ 本批要证明的形状至少占一条：多 pilot / 同规则 take→gain / target 写点 / 读者四族 / 未知生成量。
 * 名单是**构建期常量**：换 pilot 必须改这里并重跑 `--write`，不改即无 pilot（不按环境变量/运行时输入猜）。
 */
export const RESOURCE_MODEL_PILOTS = [
  // B2b 五条（kind 覆盖矩阵：count / stack / flag / window / form+targetScoped）
  { chr: '长离', key: 'lihuo', kind: 'count' },
  { chr: '忌炎', key: '锐意', kind: 'stack' },
  { chr: '菲比', key: 'gaojie', kind: 'flag' },
  { chr: '景燃', key: 'yinYangUntil', kind: 'window' },
  { chr: '千咲', key: 'c1FixAt', kind: 'form' },
  // B2c ①：同规则 take→gain 有序依赖（`take:{ksz:'all'}` + `gain:{灵萃:'10 * removed'}`）
  { chr: '珂莱塔', key: '灵萃', kind: 'count' },
  { chr: '珂莱塔', key: 'ksz', kind: 'count' },
  // B2c ②：一角色多 pilot（菲比 / 忌炎 / 景燃 / 千咲 / 珂莱塔 各有 2 条以上，互不覆盖）
  { chr: '忌炎', key: '破阵值', kind: 'count' },
  { chr: '忌炎', key: '破阵', kind: 'stack' },
  { chr: '菲比', key: 'fy', kind: 'count' },
  { chr: '景燃', key: '命火', kind: 'count' },
  // B2c ③：带 target 步的写点（规则 ①/①b/⑥ 都带 target.ledgerOnly；按目标分桶）
  { chr: '千咲', key: 'jiaoUntil', kind: 'window' },
  // B2c ⑤：未知生成量（unknown + 轴级输入 ktyJdGain，默认 0；异常声明 genUnknown）
  { chr: '卡提希娅', key: '决意', kind: 'count' },
  // ★ B3：条件读者（conditional ×4：gate + who + presence 两半；容器层数恒 1）
  { chr: '弗洛洛', key: 'cmdEff', kind: 'stack' },
  // ★ B3：线性读者 + min 门（满 6 层才给每层 0.05；团队/自身两档）+ presence/ elemType 修饰
  { chr: '西格莉卡', key: '祝福', kind: 'stack' },
  // ★ B3：线性读者 + onlyTypes（声骸技能）+ team；同时验证 res+stack 双声明（container 也在 res 里）
  { chr: '洛瑟菈', key: 'jiao', kind: 'stack' },
  // ★ B3：线性读者 + forChr（露西/丽贝卡）+ min 2 + duration 120
  { chr: '露西', key: '后门', kind: 'stack' },
]

export const DATA_FILE = 'resourceModelPackagesData.js'
const WS = fileURLToPath(new URL('../../', import.meta.url))
const sha256 = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex')
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** 一角色一包（B3）：把该角色的全部 pilot 资源投影进同一个包里（`migration.pilots[]` 多 pilot）。
 *  包体只留 pilot 资源与挂在它们身上的条目；每个 pilot 各留一份整包 sha256（同一角色同一份源包 ⇒ 同一 sha）。 */
export function projectCharacterPackage(pkg, pilotKeys) {
  if (!isObj(pkg) || !isObj(pkg.bundle) || !Array.isArray(pkg.bundle.resources)) {
    throw new Error(`角色包投影失败（${pkg && pkg.chr}）：包体缺少 bundle.resources`)
  }
  const keys = pilotKeys.slice()
  const resList = keys.map((key) => {
    const res = pkg.bundle.resources.find((item) => item && item.key === key)
    if (!res) throw new Error(`pilot 包投影失败：${pkg.chr} 包里没有资源 ${key}`)
    return res
  })
  const ids = new Set(resList.map((res) => res.id))
  const pick = (list) => (Array.isArray(list) ? list.filter((item) => item && ids.has(item.res)) : [])
  const sourceSha = sha256(canonicalJson(pkg))
  return {
    format: pkg.format,
    chr: pkg.chr,
    scope: 'character',
    schemaVersion: pkg.schemaVersion,
    na: false,
    bundle: {
      resources: resList,
      sources: pick(pkg.bundle.sources),
      consumers: pick(pkg.bundle.consumers),
      stateWrites: pick(pkg.bundle.stateWrites),
      passives: pick(pkg.bundle.passives),
      anomalies: pick(pkg.bundle.anomalies),
    },
    migration: {
      pilots: resList.map((res) => ({
        key: res.key,
        rid: res.id,
        kind: res.kind,
        legacyRuleIndexes: res.legacy && Array.isArray(res.legacy.ruleIndexes) ? res.legacy.ruleIndexes.slice() : [],
        sourcePackageSha256: sourceSha,
      })),
    },
  }
}

/** 单 pilot 视图（保留给探针/单元测试）：一资源一包，`migration.pilot` 单条。 */
export function projectPilotPackage(pkg, key) {
  const one = projectCharacterPackage(pkg, [key])
  return {
    ...one,
    bundle: { ...one.bundle, resources: one.bundle.resources.slice() },
    migration: { pilot: { ...one.migration.pilots[0] } },
  }
}

/** 编译一次 → 按角色分组投影（确定性数组，顺序 = RESOURCE_MODEL_PILOTS 首次出现的角色序）。 */
export function resourceModelPilotPackages({ ws = WS } = {}) {
  const compiled = compileModel({ ws })
  if (!compiled.ok) {
    const failed = compiled.gates.filter((gate) => !gate.ok).map((gate) => gate.name)
    throw new Error(`统一资源模型编译门槛未过（${failed.join('；')}）—— pilot 包不能内联`)
  }
  const groups = []
  const index = new Map()
  for (const pilot of RESOURCE_MODEL_PILOTS) {
    if (!index.has(pilot.chr)) { index.set(pilot.chr, groups.length); groups.push({ chr: pilot.chr, keys: [] }) }
    groups[index.get(pilot.chr)].keys.push(pilot.key)
  }
  return groups.map((group) => {
    const pkg = compiled.packages.find((item) => item.scope === 'character' && item.chr === group.chr)
    if (!pkg) throw new Error(`编译器产物里没有角色包：${group.chr}`)
    return projectCharacterPackage(pkg, group.keys)
  })
}

/** 生成件正文（canonical JSON 文本；确定性由 canonicalJson + 生产序保证）。 */
export function resourceModelPackageText({ ws = WS } = {}) {
  return canonicalJson(resourceModelPilotPackages({ ws }))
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
    '// 统一资源模型 · 构建期 pilot 包（B2b）——**生成件，不要手改**。',
    '//',
    '// 生成：node ui-v2/build/resourceModelPackages.js --write',
    '// 对拍：node ui-v2/build/resourceModelPackages.js --check（生成件与现编投影不一致即 exit 1）',
    '// 守门：_scripts/test-engine.mjs C744（跨进程逐字节 + 生成件 == 现编投影）、ui-v2/tests/resourceModelRuntime.test.js。',
    '//',
    '// 为什么是生成件而不是运行时编译：浏览器不跑编译器（编译器在 Node 侧，带 node 内置模块与 shebang）。',
    '// 为什么不会漂：文本是 canonical JSON（对象键排序、数组保生产序），同一份 data/ 两次生成逐字节相同。',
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