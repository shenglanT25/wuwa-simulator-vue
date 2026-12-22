#!/usr/bin/env node
/**
 * resource-model-runtime-verify.mjs — B4 运行时准入的全库实测（只读生产件，不写 data/ 与基准）。
 *
 * 两个用途：
 *   ① `--baseline`（默认）：把 `_scripts/baseline/rotations` 里**每条有 rows 的真轴**跑两遍
 *      （flag 关 / flag 开），逐项对拍 `total / direct / effect / hits[].dmg / resourceStateLedger`。
 *      flag 关 = 旧路径；flag 开 = 统一资源模型接管**已准入**资源。两者必须逐位相同 ⇒
 *      「已准入资源与 legacy 一致」；对不上的资源必须进 `RESOURCE_MODEL_ADMISSION_DENY`（fail-closed）。
 *   ①b `--default-vs-explicit-off`（B5c 默认开启后的专项）：同一条轴跑「输入不带开关」（跟随构建期常量
 *      = 1，接管）与「显式关闭 0」（legacy）两遍，数字逐位相同**且**读数为默认臂 compiled=1/effective=1、
 *      关闭臂 compiled=1/effective=0 ⇒ 「默认切换没有改任何一个数字」，回滚路径（显式关闭）也真的回到 legacy。
 *   ② `--admission`：只跑一次，打印逐资源准入矩阵（kind/写口/读者/unknown/target/window 六维 +
 *      supported/blocked 与原因），供报告与人工复核。
 *   ③ `--admission --write/--check`：把同一份现算矩阵冻结到 `_scripts/resource-model-admission.json`；
*      `--check` 逐项对拍，任何字段漂移都 exit 1。冻结策略固定为 409 supported / 0 blocked（dmg-r4-followup 起）
 *      （284 = dmg-jingran-xingtu 起；+3 = dmg-dengdeng-light 的 灯灯 `ddSeg`／`ddJgLeft`／`blocked`；
 *        +2 = dmg-linna-patrol 的 琳奈 `linPatrol`／`linLgLast`；+2 = dmg-mofei-layers 的 莫特斐 `加强音`／`mtSongIcd`；
 *        +2 = dmg-linna-c3-mofei-card 的 琳奈 `linYdLast`／`linYdMode`；
 *        +3 = dmg-res-g6 的 炽霞【热压弹】／丹瑾【彤华】／夏空【音律】；
 *        +13 = dmg-res-g5 的 露帕 3／露西 3／心 2／吟霖 4／尤诺 1；
 *        +13 = dmg-r5-system-b 的 弗洛洛 2（乐声/定音）／西格莉卡 4（专注/回声/凝语两件）／
 *              露帕 2（追杀/追杀Used）／心 5（统御众机窗 + 了尘愿/承天则各两件）；
 *        +23 = dmg-r5-scatter-a 的 赞妮 1（冗余动能）／嘉贝莉娜 1（罪火）／洛瑟菈 4（印象/照片/impAcc/铭记）／
 *              陆·赫斯 6（日辉庇覆/日辉Cd/续写白昼/续写Cd/诊律/诊律Until）／
 *              珂莱塔 3（镜向箔/镀色晶/镀色晶Until）／卡提希娅 8（三把剑之影 + 三条 hearts + 显化两件））。
 *
 * 口径：两条跑的都是 ui-v2 生产桥 `src/engine/bridge.js`（= 浏览器同一份工厂源码 + 同一份内联包）；
 *   本脚本不复刻比较器，也不另建第二本账 —— 差异就是差异。
 *
 * 用法：
 *   node _scripts/resource-model-runtime-verify.mjs [--json] [--chars=A,B] [--limit=N] [--verbose]
 *   node _scripts/resource-model-runtime-verify.mjs --default-vs-explicit-off [--json] [--chars=A,B] [--limit=N] [--verbose]
 *   node _scripts/resource-model-runtime-verify.mjs --admission [--json]
 *   node _scripts/resource-model-runtime-verify.mjs --admission --write
 *   node _scripts/resource-model-runtime-verify.mjs --admission --check
 * 退出码：0 = 全绿（无可解释差异、准入 339/339、冻结件无漂移）；1 = 有差异 / 有未准入资源 / 冻结件漂移；2 = 用法或环境错误。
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
// ★ dmg-mofei-layers（2026-12-12）：莫特斐【节奏自由】加强音层数 + 叠层 ICD 两条资源 ⇒ 289 → 291。
// ★ dmg-linna-c3-mofei-card（2026-12-12）：琳奈 C3 预调色时间戳 + 分支两条内部资源 ⇒ 291 → 293。
// ★ dmg-res-g6（2026-12-12）：炽霞【热压弹】/ 丹瑾【彤华】/ 夏空【音律】三条资源 ⇒ 293 → 296。
// ★ dmg-res-g5（2026-12-12）：露帕【狼焰/狼魂/soulUntil】3 + 露西【传输协议/根权限/tpBonus】3 +
//   心【霆霓/xxUntil】2 + 吟霖【审判值/ylBind/punishUntil/punishNext】4 + 尤诺【灵性】1 ⇒ 296 → **309**。
// ★ dmg-g6-readers（2026-12-12）：清宵【昙体仙身】状态旗标 + 炽霞【加麻加辣】层数 ⇒ 309 → **311**。
// ★ dmg-res-g3 合入（2026-12-12）：311 → **320**（凌阳【狮魂】1 + 守岸人【实论数据】1 + 折枝 灵韵/鹤影/极意 3 +
//   散华 冰棱/冰棘/冰川/透视 4 ⇒ 56 包 / 320 资源）。
// ★ dmg-g5-readers 合入（2026-12-12）：露西【algoOn/algoStart/algoBuffUntil/algoGrace】4 +
//   露帕【spUntil】1 + 尤诺【moonUntil/moonForm】2 ⇒ 320 → **327**（三人都已有包 ⇒ 包数仍 56）。
// ★ dmg-r2-qiuluo（2026-12-12）：秋水【雾滴/雾化子弹/qsStealth/qsDoorUntil】4 + 洛可可【想象力/lokFly/lokBoxUntil】3
//   ⇒ 327 → **334**（两人都已有包 ⇒ 包数仍 56）。
// ★ dmg-r3-emptyblocks 合入（2026-12-12）：四个「空资源块」角色建池 ⇒ 334 → **346**（+12）：
//   渊武【锋芒 / 雷之楔窗 / 雷池窗 / 协同 ICD / 雷厉风行窗 / 按秒簿记】6 ｜ 桃祈【磐岩护壁 / 刚柔化势 /
//   护壁到期窗（C3）/ 磐岩守势窗】4 ｜ 维里奈【光合能量】1 ｜ 秧秧(1402)【流响】1。
//   渊武 / 桃祈 / 秧秧 是**新建块**、维里奈原有空块本批首次出资源 ⇒ 角色包 61 → **64**（角色 57 → 60）。
// ★ dmg-r5-scatter-a 合入（2026-12-12）：R5 数值散点批 A（六角色 13 条原文资源）⇒ 369 → **382**（+23）：
//   赞妮【冗余动能】1 ｜ 嘉贝莉娜【罪火】1 ｜ 洛瑟菈【印象 / 照片 / impAcc / 铭记】4 ｜
//   陆·赫斯【日辉庇覆 / 日辉Cd / 续写白昼 / 续写Cd / 诊律 / 诊律Until】6 ｜
//   珂莱塔【镜向箔 / 镀色晶 / 镀色晶Until】3 ｜ 卡提希娅【神权/异权/人权剑之影 3 + 人权之心/神权之意/异权之力 3 +
//   显化 / 显化Until 2】8。六人**都已有包** ⇒ 角色包仍 64（角色 60）。
// ★ dmg-r4-windows 合入（2026-12-12）：R4 形态窗批（五角色 11 条原文资源）⇒ 382 → **393**（+11）：
//   爱弥斯【流溢辉光 / 光翼共奏之时窗 / 流光增幅窗 / 于此释放窗】4 ｜ 布兰特【喝彩 / 幕间掌声】2 ｜
//   奥古斯塔【战势 / 权炳】2 ｜ 安可【失序值 / 黑咩失序】2 ｜ 守岸人【坍缩核】1。
//   五人都已有包 ⇒ 角色包仍 64（角色 60）；11 条全部「无乘区读者」（资源账 + 入口），逐击伤害 0 漂移。
// ★ dmg-r5-form-c 合入（2026-12-12）：R5 形态/段位批 C（六角色 11 条原文资源）⇒ 393 → **404**（+11）：
//   釉瑚【霜色 / 飞白】2 ｜ 鉴心【气 / 周天】2 ｜ 秧秧·玄翎【贯珠】1 ｜ 景燃【阴阳】1 ｜
//   千咲【电锯热力 / 命弦·本流 / 命弦·本流按秒簿记】3 ｜ 绯雪【居合架势 / 居合架势·寒意未满次数】2。
//   六人都已有包 ⇒ 角色包仍 64（角色 60）；11 条全部「无乘区读者」（资源账 + 入口），逐击伤害 0 漂移。
// ★ feixue-hy-gain 合入（2026-12-12）：绯雪【寒意】命中回复 + 显示取整门槛 ⇒ 404 → **405**（+1）：
//   绯雪【寒意·显示满值（hyFull，flag，`res.hy >= 295` 的只读判定位）】1。角色包仍 64（角色 60）。
//   顺带修内联视图白名单：`ui-v2/build/resourceModelPackages.js` 的 `ENTRY_FIELDS` 补 `oncePerAction`
//   （漏了这个字段 ⇒ 带 `oncePerAction` 的写点/来源在准入里恒判「与引擎规则不一致」，本批两处 blocked）。
// ★ dmg-r4-followup 合入（2026-12-12）：R4 收尾批 ⇒ 405 → **410**（+5）：
//   爱弥斯【即刻响应】1 ｜ 安可【白咩失序】1 ｜ 守岸人【坍缩核·最近生成时刻 / 待演化枚数 / 已演化枚数】3。
//   前两条是状态位、后三条是派生排程字段（都无乘区读者；守岸人那三条的读者是「演化派生段」，不是乘区）。
// ★ dmg-r5-readers 合入（2026-12-12）：R5 数值**读者**批（三条既有资源的乘区读者 + 一个窗容器）⇒ 410 → **411**（+1）：
//   卡提希娅【sqxh（神权之意×显化·窗容器）】1 —— 其余两条读者不新增资源对象
//   （洛瑟菈【铭记】改用规则 `add` 读既有资源、陆·赫斯【续写白昼】改写入既有目标状态）。
//   角色包仍 64（角色 60）。**本批反向**：三条读者**都会动数字**，逐行归因见
//   `_work\dmg-r5-readers.md` §5；baseline 已按 `--relock=verified` 留痕重锁。
// ★ dmg-r5-form-followup 合入（2026-12-12）：R5 收尾批 ⇒ 411 → **412**（+1）：千咲【电锯模式】形态位（`res.电锯模式`，
//   进入 e11/e12、退出 r21）。**无乘区读者**（只驱动「命弦·本流的按秒获得」与「电锯热力的重置前提」两条资源账）；
//   角色包仍 64（角色 60）。同批：秧秧·玄翎【贯珠】接上 337.98% 追加段（独立 tag，不改资源数）。
// ★ parallel/dodge-consumers（2026-12-12）：通用 `dodgeSuccess` 的前两名**消费者** ⇒ 412 → **414**（+2）：
//   秧秧·玄翎【dodgeWin（成功闪避可触发窗口，window）】1 ＋ 丹瑾【djDodge（绯光·逐影触发窗口，stack：dur 表达式
//   `axisVal('djDodgeWin')`）】1。两条都是「事件账」：**零伤**（不造命中、不进伤害账本），
//   读者分别是「消耗 50【流响】的事件规则」与静态条目 `dj_pass_gz` 的 `resGate`；默认窗长 0 ⇒ baseline 0 漂移
//   （丹瑾两张成对卡按 `--relock=verified` 留痕重锁：门从手填改真事件、两臂各补一条 s1 行）。
//   角色包仍 64（角色 60）。
// ★ qx-energy-formula（2026-12-12）：千咲两条**计时/闸门**资源 ⇒ 412 → **414**（+2）：
//   `res.sawUntil`（电锯模式到期时刻：进入模式 e11/e12 与模式内每次造成伤害刷新 `t+6`，超时退出）与
//   `res.qxMxBan`（掠行后 1 秒内不按秒获得【命弦·本流】）。两条都**没有乘区/倍率读者**（只驱动资源账与形态位）；
//   角色包仍 64（角色 60）。同批把【锯环残响】的生成/消耗接成 Wu 的倍率公式（不新增资源，只改量）。
// ★ 2026-12-15 三角色机制修复批：418 → **419**（+1）—— 莫宁【谐振场截止时刻】`moFieldUntil`
//   （window：变1/z11/r01 开窗 t+25、r11 仅在窗内展开强谐振场并关窗）；无乘区读者（只驱动强谐振场门）。
const ADMISSION_POLICY = Object.freeze({ total: 419, supported: 419, blocked: 0 })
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
        // ★ B5c：构建期默认 1（开启）。锚点只记位置，值由 C743/专项断言核。
        defaultOn: sourceAnchor('ui-v2/build/resourceModelRuntimeSource.js', 'var RESOURCE_MODEL_RUNTIME_DEFAULT ='),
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

/** 两份结果的逐位对拍（total / direct / effect / 逐击 / 资源账 / 除只读读数外的整份结果）。 */
function resultProblems(base, other) {
  const problems = []
  const baseHits = base.hits.map((hit) => hit.dmg)
  const otherHits = other.hits.map((hit) => hit.dmg)
  if (base.total !== other.total) problems.push(`total ${base.total} ≠ ${other.total}（Δ ${other.total - base.total}）`)
  if (base.direct !== other.direct) problems.push(`direct ${base.direct} ≠ ${other.direct}`)
  if (base.effect !== other.effect) problems.push(`effect ${base.effect} ≠ ${other.effect}`)
  if (!sameJson(baseHits, otherHits)) {
    const at = firstDiffIndex(baseHits, otherHits)
    problems.push(`hits[${at}] ${baseHits[at]} ≠ ${otherHits[at]}（长度 ${baseHits.length}/${otherHits.length}）`)
  }
  if (!sameJson(base.resourceStateLedger, other.resourceStateLedger)) {
    const a = base.resourceStateLedger
    const b = other.resourceStateLedger
    const at = firstDiffIndex(a.map((x) => JSON.stringify(x)), b.map((x) => JSON.stringify(x)))
    problems.push(`resourceStateLedger[${at}] 不同`)
  }
  if (!sameJson(stripRuntime(base), stripRuntime(other))) {
    const keys = Object.keys(stripRuntime(other)).filter((key) => !sameJson(stripRuntime(base)[key], stripRuntime(other)[key]))
    if (keys.length && !problems.length) problems.push(`结果其它字段不同：${keys.join(',')}`)
  }
  return problems
}

export function compareRotation(rot, resourceModel, simulate = simulateAxis) {
  const input = inputOfRotation(rot)
  const off = simulate({ ...input, resourceModelRuntime: 0 })
  const on = simulate({
    ...input,
    resourceModelRuntime: 1,
    ...(resourceModel === undefined ? {} : { resourceModel }),
  })
  const problems = resultProblems(off, on)
  return { ok: problems.length === 0, problems, off, on }
}

/**
 * 默认臂 vs 显式关闭臂（B5c）：输入**不带** `resourceModelRuntime`（跟随构建期常量，B5c = 1）与输入带
 * `0`（显式关闭 ⇒ legacy）逐位对拍。除了数字，还核两臂的开关读数与 fingerprint 同源读数：
 * 默认臂 `compiled=1 / effective=1 / runtime=null`，关闭臂 `compiled=1 / effective=0 / runtime=0`
 * —— 「构建期默认真的接管了」与「显式关闭真的回 legacy」都由读数守，不靠注释。
 */
export function compareDefaultVsExplicitOff(rot, simulate = simulateAxis) {
  const input = inputOfRotation(rot)
  const def = simulate(input)
  const off = simulate({ ...input, resourceModelRuntime: 0 })
  const runtimeOf = (result) => (result && result.resourceModelRuntime) || {}
  const defRuntime = runtimeOf(def)
  const offRuntime = runtimeOf(off)
  const defFlag = defRuntime.flag || {}
  const offFlag = offRuntime.flag || {}
  const defFingerprintFlag = (defRuntime.fingerprint && defRuntime.fingerprint.flag) || {}
  const offFingerprintFlag = (offRuntime.fingerprint && offRuntime.fingerprint.flag) || {}
  const problems = []
  if (defRuntime.enabled !== true) problems.push(`默认臂未接管（enabled=${JSON.stringify(defRuntime.enabled)}）`)
  if (defFlag.compiled !== 1) problems.push(`默认臂 flag.compiled=${JSON.stringify(defFlag.compiled)} ≠ 1`)
  if (defFlag.effective !== 1) problems.push(`默认臂 flag.effective=${JSON.stringify(defFlag.effective)} ≠ 1`)
  if (defFlag.runtime !== null) problems.push(`默认臂 flag.runtime=${JSON.stringify(defFlag.runtime)} ≠ null（缺省 = 跟随构建期常量）`)
  if (defFingerprintFlag.compiled !== 1 || defFingerprintFlag.effective !== 1) {
    problems.push(`默认臂 fingerprint.flag.compiled/effective=${JSON.stringify(defFingerprintFlag.compiled)}/${JSON.stringify(defFingerprintFlag.effective)} ≠ 1/1`)
  }
  if (offRuntime.enabled !== false) problems.push('显式关闭臂仍接管（enabled≠false）')
  if (offFlag.compiled !== 1) problems.push(`关闭臂 flag.compiled=${JSON.stringify(offFlag.compiled)} ≠ 1（输入不许改构建期常量）`)
  if (offFlag.effective !== 0) problems.push(`关闭臂 flag.effective=${JSON.stringify(offFlag.effective)} ≠ 0`)
  if (offFlag.runtime !== 0) problems.push(`关闭臂 flag.runtime=${JSON.stringify(offFlag.runtime)} ≠ 0`)
  if (offFingerprintFlag.effective !== 0) problems.push(`关闭臂 fingerprint.flag.effective=${JSON.stringify(offFingerprintFlag.effective)} ≠ 0`)
  problems.push(...resultProblems(off, def))
  const pick = (flag) => ({ compiled: flag.compiled ?? null, effective: flag.effective ?? null, runtime: flag.runtime ?? null })
  return { ok: problems.length === 0, problems, def, off, arms: { defaultArm: pick(defFlag), explicitOffArm: pick(offFlag) } }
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
  if (has('default-vs-explicit-off') && has('admission')) {
    process.stdout.write('[res-runtime-verify] 用法错误：--default-vs-explicit-off 是全库对拍，不能与 --admission 同用\n')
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
  const defOffDiffs = []
  const withDefaultArm = has('default-vs-explicit-off')
  let arms = null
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
    if (withDefaultArm) {
      const pair = compareDefaultVsExplicitOff(rot)
      if (!arms) arms = pair.arms
      if (!pair.ok) defOffDiffs.push({ id, chr: rot.chr, chain: rot.chain, problems: pair.problems, steps: pair.def.resourceModelRuntime.steps })
      else if (has('verbose')) process.stdout.write(`  ✓ ${id}（default vs explicit-off 0 差异）\n`)
    }
  }

  const summary = {
    rotations: checked,
    diffs: diffs.length,
    flagged: diffs.map((item) => item.id),
    admission: { total: admission.total, supported: admission.supported, blocked: admission.blocked },
    // B5c：默认臂（跟随构建期常量 1）与显式关闭臂（0）的全库对拍；只有传 --default-vs-explicit-off 才有这一段。
    ...(withDefaultArm ? {
      defaultVsExplicitOff: {
        rotations: checked,
        diffs: defOffDiffs.length,
        flagged: defOffDiffs.map((item) => item.id),
        // 两臂读数取**实测**（不再是常量）：默认臂应 compiled=1/effective=1/runtime=null，关闭臂 1/0/0。
        defaultArm: arms ? arms.defaultArm : null,
        explicitOffArm: arms ? arms.explicitOffArm : null,
      },
    } : {}),
  }
  const ok = diffs.length === 0 && admission.blocked === 0 && (!withDefaultArm || defOffDiffs.length === 0)
  if (has('json')) process.stdout.write(JSON.stringify({ summary, diffs, defaultVsExplicitOff: withDefaultArm ? defOffDiffs : undefined }, null, 2) + '\n')
  else {
    for (const item of diffs) {
      process.stdout.write(`✗ ${item.id}（${item.chr} c${item.chain}）：${item.problems.join('；')}\n  模型驱动：${item.writers.join(', ') || '(无)'}\n`)
    }
    process.stdout.write(`[res-runtime-verify] 轴 ${checked} 条 ｜ 与 legacy 逐位一致 ${checked - diffs.length} ｜ 差异 ${diffs.length} ｜ 准入 supported ${admission.supported}/${admission.total}\n`)
    if (withDefaultArm) {
      for (const item of defOffDiffs) {
        process.stdout.write(`✗ [default-vs-off] ${item.id}（${item.chr} c${item.chain}）：${item.problems.join('；')}\n`)
      }
      process.stdout.write(`[res-runtime-default-vs-off] 轴 ${checked} 条 ｜ 默认臂（构建期 1）与显式关闭臂（0）逐位一致 ${checked - defOffDiffs.length} ｜ 差异 ${defOffDiffs.length} ｜ 默认臂 flag compiled=${arms ? arms.defaultArm.compiled : '?'}/effective=${arms ? arms.defaultArm.effective : '?'} ｜ 关闭臂 flag compiled=${arms ? arms.explicitOffArm.compiled : '?'}/effective=${arms ? arms.explicitOffArm.effective : '?'}\n`)
    }
    process.stdout.write(`结论：${ok
      ? `✓ 已准入资源与 legacy 逐位一致（flag off = flag on）${withDefaultArm ? '；默认开启与显式关闭全库逐位一致（默认 1 = 显式 0）' : ''}`
      : '✗ 有差异或未准入资源 —— 对不上的资源必须进 RESOURCE_MODEL_ADMISSION_DENY'}\n`)
  }
  return ok ? 0 : 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => { process.exitCode = code }).catch((error) => {
    process.stdout.write(`[res-runtime-verify] ERR ${error && error.stack}\n`)
    process.exitCode = 2
  })
}
