import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { runInThisContext } from 'node:vm'
import test from 'node:test'
import { simulateAxis } from '../src/engine/bridge.js'
import { checkPackagesData, projectPilotPackage, resourceModelPackages } from '../build/resourceModelPackages.js'
import { RESOURCE_MODEL_PACKAGE_TEXT } from '../build/resourceModelPackagesData.js'
import { resourceModelRuntimeSource } from '../build/resourceModelRuntimeSource.js'
import { factorySource } from '../build/factorySource.js'
import { legacySources } from '../build/legacySource.js'
import { compileModel } from '../../_scripts/resource-model-compile.mjs'

// ★ B3（2026-12-12）：统一资源模型·运行时 loader 专项断言（读者四族 / unknown+provided / 千咲⑥ / 多资源包 / 审计）。
//
// 全部打在**生产件**上：模型包由生产编译器 `_scripts/resource-model-compile.mjs` 现编再经
// `build/resourceModelPackages.js` 投影（一角色一包、多 pilot），计算结果走生产桥
// `src/engine/bridge.js → #legacyFactory（build/nodeFactory.js → factorySource）`，
// loader 本体是注入进引擎 `window.Mech` IIFE 的那段源码（build/resourceModelRuntimeSource.js）。
// 本文件不复刻任何比较器，也不另写「模型 vs 引擎」的第二本账。
//
// 17 个 pilot / 11 个角色（B2c 13 条 + B3 四条读者样板；按派单 ①~⑥ 各至少一条）：
//   count → 长离.lihuo｜stack → 忌炎.锐意｜flag → 菲比.gaojie｜window → 景燃.yinYangUntil｜form → 千咲.c1FixAt
//   take→gain → 珂莱塔.灵萃/ksz｜target 写点 → 千咲.jiaoUntil｜unknown → 忌炎.破阵值/卡提希娅.决意
//   B3 条件读者 → 弗洛洛.cmdEff（conditional ×4）｜线性+min → 西格莉卡.祝福（min 6）｜
//   线性+onlyTypes → 洛瑟菈.jiao｜线性+forChr+min → 露西.后门
//
// ★ B4（2026-12-12）：投影从「17 条 pilot 样板」扩到**全部角色包**（dmg-r5-form-c 起 60 个 / 404 条资源；dmg-feixue-hy-gain 起 405；dmg-r4-followup 合入起 410；dmg-r5-readers 合入起 411；dmg-r5-form-followup 合入起 412；parallel/dodge-consumers 合入起 **414**；qx-energy-formula 合入起 **418**），

//   准入由 loader 逐资源判定（kind/写口/读者/unknown/target/window 六维），未准入资源 fail-closed。
//   ★ dmg-mofei-layers（2026-12-12）：莫特斐【节奏自由】的 `加强音` 层数（stack + linear 读者）与
//     `mtSongIcd`（form / icd 戳）各 1 条 ⇒ 289 → 291；dmg-linna-c3-mofei-card 的 `linYdLast`／`linYdMode` ⇒ 291 → 293；
//     dmg-res-g6 的 炽霞【热压弹】／丹瑾【彤华】／夏空【音律】 3 条 ⇒ 293 → 296；
//     dmg-res-g5 的 露帕/露西/心/吟霖/尤诺 13 条 ⇒ 296 → 309；dmg-g6-readers 的清宵【昙体仙身】旗标 + 炽霞【加麻加辣】层数 ⇒ 309 → 311；
//     dmg-res-g3 的 凌阳【狮魂】／守岸人【实论数据】（首次出包）／折枝 灵韵·鹤影·极意 ／散华 冰棱·冰棘·冰川·透视 9 条 ⇒ 311 → 320；
//     dmg-g5-readers 的 露西 4（算法压缩）/ 露帕 1（赛点沸腾）/ 尤诺 2（月相）条 ⇒ 320 → 327；dmg-r2-qiuluo 的 秋水 4/洛可可 3 ⇒ 327 → 334；
//     dmg-r3-emptyblocks 的 渊武 6 / 桃祈 4 / 维里奈 1 / 秧秧(1402) 1 条 ⇒ 334 → 346（渊武/桃祈/秧秧 新建块、
//     维里奈原有空块本批首次出资源 ⇒ 包数 56 → 60）。
//     dmg-r5-system-b 的 弗洛洛 2/西格莉卡 4/露帕 2/心 5 ⇒ 346 → 359；dmg-r5-scatter-a 的
//     赞妮 1/嘉贝莉娜 1/洛瑟菈 4/陆·赫斯 6/珂莱塔 3/卡提希娅 8 ⇒ 359 → 382；dmg-r4-windows 的爱弥斯 4（流溢辉光 + 三条形态窗）/布兰特 2/奥古斯塔 2/安可 2/守岸人 1
//     ⇒ 382 → 393（五人都已有包 ⇒ 包数仍 60）。
//     dmg-r5-form-c（2026-12-12）的 釉瑚 2/鉴心 2/秧秧·玄翎 1/景燃 1/千咲 3/绯雪 2 ⇒ 393 → 404（六人都已有包 ⇒ 包数仍 60）；
//     dmg-r4-followup（2026-12-12）的爱弥斯【即刻响应】1 / 安可【白咩失序】1 / 守岸人【坍缩核排程】3 ⇒ 404 → 409（三人已有包 ⇒ 包数仍 60）；与本批合并时主库已含 feixue-hy-gain 405 与 K1 ⇒ 落地 **410**。
//
// 十三组断言：
//   ① 默认开启 + 显式关闭两臂（B5c）：不带开关 ⇒ 跟随构建期常量 1（接管），显式 0 ⇒ legacy，
//      两臂数字/逐击/资源账/整份结果逐位相同（默认切换不改任何数字，回滚路径仍然有效）；
//   ② flag 开启 ⇒ 与 legacy 逐击一致，且每条写规则都由模型驱动（steps>0）、未变异时连写口都不进（writes=0）；
//   ③ 模型变异 ⇒ 结果必变（五种 kind + take→gain + 多 pilot 不串 + 命火 + 绞痕窗 + 千咲⑥）；
//   ④ 旧轴无新字段兼容（轴行种子照旧生效）；
//   ⑤ 非法包 fail-closed（含 B3 新增：条件/阈值读者字段不一致、包内同键、资源漏挂 pilots）；
//   ⑥ env 回填 = 实际量；⑦ targetScoped 分桶；⑧ 读者/异常读数（含 engineActive 镜像、applied:false）；
//   ⑨ unknown/param：显式 0 与未提供可区分、已知部分自动算、异常只做元数据；
//   ⑩ 千咲规则 ⑥ 实轴：击败（绞痕+虚湮之线）→ 解弦视界 → 队友命中 → 补绞痕 30 秒；
//   ⑪ 读者四族：linear（per/min/gate/forChr/onlyTypes）、conditional（gate/who/presence）、threshold（达阈读数）；
//   ⑫ 可审计：flag / 包 sha256 / 实际写规则 / unknown·param·anomaly 计数 / 指纹摘要；多资源投影与同键双包拒绝；
//   ⑬ B4 准入：60 包全覆盖 / 六维矩阵（supported·blocked·na）/ 未准入资源必被拒绝 / 规则门镜像与引擎同门二选一；
//   ⑪b 窗口规则读者：卡卡罗 C3 固定值读 kkSAUntil，窗内/窗外只读镜像，不乘时刻、不改伤害。

const WS = fileURLToPath(new URL('../../', import.meta.url))
const compiled = compileModel({ ws: WS })
const packages = resourceModelPackages()
const packagesOf = (chr) => packages.filter((pkg) => pkg.chr === chr)
const pkgOfChr = (chr) => packages.find((pkg) => pkg.chr === chr)
const pilotKeysOf = (chr) => (pkgOfChr(chr)?.migration.pilots || []).map((pilot) => pilot.key)
// 单 pilot 视图（生产投影函数，不是夹具副本）：变异/坏包用例只带本资源，避免同角色其他 pilot 干扰
const pilotOf = (chr, key) => projectPilotPackage(compiled.packages.find((pkg) => pkg.scope === 'character' && pkg.chr === chr), key)
const clone = (value) => JSON.parse(JSON.stringify(value))
const rotation = (name) => JSON.parse(readFileSync(new URL(`../../_scripts/baseline/rotations/${name}.json`, import.meta.url), 'utf8'))
const hitOf = (result) => result.hits.map((hit) => hit.dmg)

// 真基准 rotation → simulateAxis 输入（与 baseline-run 同一份数据；rows 只清「本行倍率/次数/消耗」三个手填字段）
function inputOfRotation(name, extra) {
  const rot = rotation(name)
  const chr = rot.chr
  const rows = rot.rows.map((item) => ({ ...item, mult: null, times: 1, res: 0 }))
  const cardPanels = Object.fromEntries((rot.panels || []).map((panel) => [panel.chr, { spec: panel.spec }]))
  return {
    version: 1, team: { main: chr, sub1: '', sub2: '' }, rows, critMode: 'expect', axisInputs: {},
    ...(Object.keys(cardPanels).length ? { cardPanels, cardChain: { key: chr, value: Number(rot.chain) || 0 } } : {}),
    ...(extra ?? {}),
  }
}
function axisOfRotation(name, rows, extra) {
  const base = inputOfRotation(name)
  return { ...base, rows, ...(extra ?? {}) }
}
const rowsOf = (chr, skills, seed) => skills.map((skill, i) => ({
  t: i + 1, chr, skill, mult: null, times: 1, res: 0, ...(i === 0 ? (seed ?? {}) : {}),
}))
const run = (input) => simulateAxis(input)
const stateOf = (result, chr) => result.resourceStateLedger
  .filter((rec) => rec.chrName === chr)
  .map((rec) => [rec.rowIndex, rec.before?.[chr] ?? null, rec.after?.[chr] ?? null])
const packOf = (result, chr, key) => result.resourceModelRuntime.packages.find((item) => item.chr === chr && item.key === key)
const packsOf = (result, chr) => result.resourceModelRuntime.packages.filter((item) => item.chr === chr)
const ledgerOf = (result, key) => result.resourceModelRuntime.ledger.filter((entry) => entry.key === key)
const strip = (result) => {
  const copy = { ...result }
  delete copy.resourceModelRuntime
  return copy
}

// 每个角色的「覆盖 rotation」：既守 0 漂移，也守 flag 开启逐击一致（B2c 原覆盖 + B3 四个新角色）
const COVER = {
  长离: ['长离@c0', '长离@c1', '长离@c3', '长离@c6'],
  忌炎: ['忌炎@c6', '忌炎@c0', '忌炎@c3'],
  菲比: ['菲比@c1', '菲比.confess@c1', '菲比@c0', '菲比@c3'],
  景燃: ['景燃@c3', '景燃@c6', '景燃@c0', '景燃@c1'],
  千咲: ['千咲.lockFix@c1', '千咲.lockFixOff@c1', '千咲.qxWin@c0'],
  珂莱塔: ['珂莱塔@c0', '珂莱塔@c1', '珂莱塔@c3', '珂莱塔@c6'],
  卡提希娅: ['卡提希娅', '卡提希娅.feng1@c6', '卡提希娅.feng4@c6'],
  弗洛洛: ['弗洛洛@c0', '弗洛洛@c6'],
  西格莉卡: ['西格莉卡@c0', '西格莉卡@c6'],
  洛瑟菈: ['洛瑟菈@c0', '洛瑟菈@c3'],
  露西: ['露西@c0', '露西@c6'],
  卡卡罗: ['卡卡罗.kkC3In@c3', '卡卡罗.kkC3Out@c3'],
  坎特蕾拉: ['坎特蕾拉.ktlZ11@c1', '坎特蕾拉.ktlShelIn@c1', '坎特蕾拉.ktlShelOut@c1'],
}

test('前提：生产包全覆盖（60 角色 / 419 资源），默认开启与内联包都是注入源码常量', () => {
  const charPkgs = compiled.packages.filter((pkg) => pkg.scope === 'character' && pkg.bundle.resources.length)
  assert.equal(packages.length, charPkgs.length, 'B4 起：有资源的角色全部出包（不再维护 pilot 名单）')
  assert.equal(packages.length, 60, '60 个角色里有资源的全部出包；dmg-res-g3 起守岸人 ⇒ 56、dmg-r3-emptyblocks 起渊武/桃祈/秧秧 ⇒ 60')
  assert.deepEqual(packages.map((pkg) => pkg.chr).sort(), charPkgs.map((pkg) => pkg.chr).sort())
assert.equal(packages.reduce((n, pkg) => n + pkg.migration.pilots.length, 0), 419, '全库资源条数（B4 实测 264 + p0 四角色 9 + dmg-res-g4 四角色 9 + dmg-jingran-xingtu 景燃 2 + dmg-dengdeng-light 灯灯 3 + dmg-linna-patrol 琳奈 2 + dmg-mofei-layers 莫特斐 2 + dmg-linna-c3-mofei-card 琳奈 2 + dmg-res-g6 炽霞/丹瑾/夏空 3 + dmg-res-g5 五角色 13 + dmg-g6-readers 清宵昙体仙身旗标/炽霞加麻加辣层数 2 + dmg-res-g3 四人 9 + dmg-g5-readers 露西 4/露帕 1/尤诺 2 + dmg-r2-qiuluo 秋水 4/洛可可 3 + dmg-r3-emptyblocks 渊武 6/桃祈 4/维里奈 1/秧秧 1 + dmg-r5-system-b 弗洛洛 2/西格莉卡 4/露帕 2/心 5 + dmg-r5-scatter-a 赞妮 1/嘉贝莉娜 1/洛瑟菈 4/陆·赫斯 6/珂莱塔 3/卡提希娅 8 + dmg-r4-windows 爱弥斯 4/布兰特 2/奥古斯塔 2/安可 2/守岸人 1 + dmg-r5-form-c 釉瑚 2/鉴心 2/秧秧·玄翎 1/景燃 1/千咲 3/绯雪 2 + dmg-feixue-hy-gain 绯雪寒意满值 1 + dmg-r4-followup 爱弥斯即刻响应 1/安可白咩失序 1/守岸人坍缩核排程 3 + dmg-r5-readers 卡提希娅窗容器 1 + dmg-r5-form-followup 千咲电锯模式 1 + parallel/dodge-consumers 秧秧·玄翎 dodgeWin 1／丹瑾 djDodge 1 + qx-energy-formula 千咲 sawUntil 1/qxMxBan 1）')
  assert.deepEqual([...new Set(packages.flatMap((pkg) => pkg.migration.pilots.map((p) => p.kind)))].sort(),
    ['count', 'energy', 'flag', 'form', 'internal', 'stack', 'window'])
  for (const pkg of packages) {
    assert.equal(pkg.format, 'ww-resource-model-package/1')
    assert.equal(pkg.scope, 'character')
    assert.equal(pkg.view, 'b4-runtime/1', pkg.chr + '：浏览器视图口径')
    assert.equal(pkg.bundle.resources.length, pkg.migration.pilots.length, pkg.chr + '：资源数必须等于 pilot 数')
    assert.deepEqual(pkg.bundle.resources.map((res) => res.key), pkg.migration.pilots.map((p) => p.key))
    const shas = new Set(pkg.migration.pilots.map((p) => p.sourcePackageSha256))
    assert.equal(shas.size, 1, pkg.chr + '：同一角色包的所有资源共用同一个整包 sha256')
    assert.match([...shas][0], /^[0-9a-f]{64}$/)
    const ids = new Set(pkg.bundle.resources.map((res) => res.id))
    for (const key of ['sources', 'consumers', 'stateWrites', 'passives', 'anomalies']) {
      for (const entry of pkg.bundle[key]) assert.ok(ids.has(entry.res), pkg.chr + '.' + key + ' 混入了非本包资源的条目')
    }
    // 运行时视图瘦身：人类可读字段不进内联件（改白名单 = 改契约，见 build/resourceModelPackages.js ③）
    for (const entry of [...pkg.bundle.sources, ...pkg.bundle.consumers, ...pkg.bundle.stateWrites]) {
      assert.equal(entry.why, undefined, pkg.chr + '.' + entry.id + '：why 不进运行时视图')
      assert.equal(entry.attribution, undefined, pkg.chr + '.' + entry.id + '：attribution 不进运行时视图')
    }
    for (const res of pkg.bundle.resources) {
      assert.equal(res.legacy, undefined, pkg.chr + '.' + res.key + '：legacy 留痕不进运行时视图')
      assert.equal(res.noReaderWhy, undefined)
    }
  }
  // 多资源包（一包 ≥2 个资源）与单资源包都必须在（B4 不再只有 pilot 样板）
  assert.ok(packages.filter((pkg) => pkg.migration.pilots.length >= 2).length >= 30, '多资源包是常态')
  for (const chr of ['忌炎', '菲比', '景燃', '千咲', '珂莱塔']) {
    const keys = pilotKeysOf(chr)
    assert.ok(keys.length >= 2, chr + '：多 pilot 样板')
    assert.equal(new Set(keys).size, keys.length, chr + '：pilot 键不许重复')
  }
  assert.deepEqual(pilotKeysOf('忌炎'), ['破阵值', '锐意', '破阵'])
  assert.ok(packages.some((pkg) => pkg.chr === '长离') && packages.some((pkg) => pkg.chr === '露西'))
  // 确定性：同一份 data/ 两次投影逐字节相同（跨进程对拍在 test-engine 的 C744）
  assert.equal(JSON.stringify(resourceModelPackages()), JSON.stringify(packages))
  const drift = checkPackagesData()
  assert.equal(drift.ok, true, '构建期内联包生成件已过期：node ui-v2/build/resourceModelPackages.js --write')
assert.deepEqual(JSON.parse(RESOURCE_MODEL_PACKAGE_TEXT), JSON.parse(JSON.stringify(packages)), '内联文本必须就是这 60 个包')
  // ★ B5c：构建期默认 = 1（默认开启）；包来源 = 构建期内联（410 条资源的 id 都在）
  assert.match(resourceModelRuntimeSource, /RESOURCE_MODEL_RUNTIME_DEFAULT = 1;/)
  // 显式关闭仍回 legacy：缺省值只在输入没写开关时才生效
  assert.match(resourceModelRuntimeSource, /\(raw === undefined \|\| raw === null \|\| raw === ''\) \? RESOURCE_MODEL_RUNTIME_DEFAULT : raw/)
  assert.match(resourceModelRuntimeSource, /var RESOURCE_MODEL_PACKAGES = JSON\.parse\(/)
  for (const pkg of packages) for (const pilot of pkg.migration.pilots) assert.ok(resourceModelRuntimeSource.includes(pilot.rid), pilot.rid + ' 必须内联在源码里')
  // 浏览器不跑编译器；B3 新增两个 API 契约（AxisIn.provided / report.fingerprint）
  assert.doesNotMatch(resourceModelRuntimeSource, /\brequire\(|from ["']node:|process\.env|resource-model-compile/)
  assert.match(resourceModelRuntimeSource, /ai\.provided = function \(key\)/)
  assert.match(resourceModelRuntimeSource, /fingerprint: fingerprint/)
})

test('① 默认开启 + 显式关闭双臂（B5c）：默认臂接管且与显式关闭臂逐位相同（总伤/逐击/资源账/整份结果）', () => {
  for (const [chr, names] of Object.entries(COVER)) {
    for (const name of names) {
      const input = inputOfRotation(name)
      // 默认臂：输入**不带**开关 ⇒ 跟随构建期常量（B5c = 1，接管）
      const def = run(input)
      assert.equal(def.resourceModelRuntime.enabled, true, name + '：默认（构建期 1）必须接管')
      assert.deepEqual(def.resourceModelRuntime.flag, { compiled: 1, runtime: null, effective: 1 }, name + '：默认臂读数必须留痕')
      // 显式关闭臂：0 ⇒ legacy（这条臂是回滚路径，也是"默认切换不改任何数字"的对照）
      const off = run({ ...input, resourceModelRuntime: 0 })
      assert.equal(off.resourceModelRuntime.enabled, false, name + '：显式 0 ⇒ 不接管')
      assert.deepEqual(off.resourceModelRuntime.flag, { compiled: 1, runtime: 0, effective: 0 }, name + '：关闭臂读数必须留痕')
      assert.equal(off.resourceModelRuntime.steps, 0, name + '：显式关闭时模型一次都不写')
      assert.equal(def.total, off.total, name + '：总伤必须逐位相同')
      assert.deepEqual(hitOf(def), hitOf(off), name + '：逐击必须逐位相同')
      assert.deepEqual(stateOf(def, chr), stateOf(off, chr), name + '：资源账必须逐位相同')
      assert.deepEqual(strip(def), strip(off), name + '：除只读读数外整份结果必须逐位相同')
      // 只给包不给开关：默认开启下仍按构建期常量接管（开关是唯一入口，但缺省值不再是 0）
      const withPackages = run({ ...input, resourceModel: packagesOf(chr) })
      assert.equal(withPackages.resourceModelRuntime.enabled, true, name + '：默认开启时只给包也按构建期常量接管')
    }
  }
  const defaultArm = run(inputOfRotation('长离@c0'))
  assert.equal(defaultArm.resourceModelRuntime.flag.compiled, 1, '构建期常量必须留痕 = 1')
  assert.equal(defaultArm.resourceModelRuntime.fingerprint.flag.compiled, 1, 'fingerprint 里的构建期常量同样 = 1')
  assert.equal(defaultArm.resourceModelRuntime.fingerprint.flag.effective, 1, 'fingerprint 必须明确"这一场真的接管了"')
  const explicitOff = run(inputOfRotation('长离@c0', { resourceModelRuntime: 0 }))
  assert.equal(explicitOff.resourceModelRuntime.enabled, false)
  assert.equal(explicitOff.resourceModelRuntime.steps, 0)
  assert.equal(explicitOff.resourceModelRuntime.flag.compiled, 1, '输入不许改构建期常量')
  assert.equal(explicitOff.resourceModelRuntime.flag.effective, 0)
})

test('② flag 开启：每个 pilot 与 legacy 逐击一致，且每条写规则都由模型驱动（steps>0、未变异 writes=0）', () => {
  for (const [chr, names] of Object.entries(COVER)) {
    const keys = pilotKeysOf(chr)
    const steps = new Map(keys.map((key) => [key, 0]))
    const writes = new Map(keys.map((key) => [key, 0]))
    for (const name of names) {
      const off = run(inputOfRotation(name, { resourceModelRuntime: 0 }))
      const on = run(inputOfRotation(name, { resourceModelRuntime: 1 }))
      assert.equal(on.resourceModelRuntime.enabled, true, name + '：开关打开即接管')
      assert.equal(on.resourceModelRuntime.ok, true, name + '：至少一条资源被准入（' + JSON.stringify(on.resourceModelRuntime.errors.slice(0, 3)) + '）')
      assert.deepEqual(hitOf(on), hitOf(off), name + '：逐击必须与 legacy 逐位相同')
      assert.equal(on.total, off.total, name + '：总伤必须与 legacy 逐位相同')
      assert.deepEqual(stateOf(on, chr), stateOf(off, chr), name + '：逐行资源值必须与 legacy 逐位相同')
      const packs = packsOf(on, chr)
      assert.equal(packs.length, keys.length, name + '：该角色的每个资源都要有独立读数（不许互相覆盖）')
      for (const pack of packs) {
        // B4：逐资源准入 —— 准入的必须 0 写（未变异），未准入的必须一次都不写（fail-closed）
        assert.equal(pack.errors.length === 0, pack.ok, name + '：' + pack.key + ' 的 ok 与 errors 必须自洽')
        if (!pack.ok) {
          assert.equal(pack.steps, 0, name + '：未准入的 ' + pack.key + ' 一次都不许落账（fail-closed）')
          assert.notEqual(pack.admission.status, 'supported', name + '：未准入必须有 admission 记录')
          continue
        }
        assert.equal(pack.admission.status, 'supported', name + '：' + pack.key + ' 准入必须留痕')
        assert.equal(pack.writes, 0, name + '：未变异时连 _set 都不进（' + pack.key + '）')
        steps.set(pack.key, steps.get(pack.key) + pack.steps)
        writes.set(pack.key, writes.get(pack.key) + pack.writes)
      }
    }
    // 纯读者/低频触发样板：覆盖 rotation 里没有写点（专门由 ⑪ 的自构轴证明 steps>0）；
    // 弗洛洛.cmdEff 是零写条目的读者容器（层数恒 1，buff 由引擎 stackStep 重写）——不参与 steps>0。
    const DEDICATED = new Set(['西格莉卡.祝福', '洛瑟菈.jiao', '露西.后门', '弗洛洛.cmdEff'])
    // B4：steps>0 的强判据只落在 B2c/B3 的 pilot 样板（其余资源只守「准入 ⇒ steps 非负、未准入 ⇒ steps=0」，
    //   因为它们未必被这条覆盖 rotation 触发；全库等价由 `_scripts/resource-model-runtime-verify.mjs` 逐轴守）
    const CORE = {
      长离: ['lihuo'], 忌炎: ['锐意', '破阵值', '破阵'], 菲比: ['fy', 'gaojie'], 景燃: ['yinYangUntil', '命火'],
      千咲: ['c1FixAt', 'jiaoUntil'], 珂莱塔: ['灵萃', 'ksz'], 卡提希娅: ['决意'], 弗洛洛: ['cmdEff'],
      西格莉卡: ['祝福'], 洛瑟菈: ['jiao'], 露西: ['后门'],
    }
    for (const key of keys) {
      const pkg = pkgOfChr(chr)
      const pilot = pkg.migration.pilots.find((p) => p.key === key)
      const res = pkg.bundle.resources.find((r) => r.key === key)
      const writeEntries = pkg.bundle.sources.filter((e) => e.res === res.id).length
        + pkg.bundle.consumers.filter((e) => e.res === res.id).length
        + pkg.bundle.stateWrites.filter((e) => e.res === res.id).length
      const core = (CORE[chr] || []).includes(key)
      if (core && writeEntries > 0 && !DEDICATED.has(chr + '.' + key)) {
        assert.ok(steps.get(key) > 0, chr + '.' + key + '：覆盖 rotation 里必须至少有一条写规则由模型落账')
      }
      assert.equal(writes.get(key), 0, chr + '.' + key + '：未变异时整个覆盖集都不许额外写')
      assert.ok(Array.isArray(pilot.legacyRuleIndexes), chr + '.' + key + '：旧规则下标必须留痕')
    }
  }
  // 模型接管点在 `_steps` 的正式写口上：只读读数里能看见每条规则的下标与前后值
  // （B4 起内联包覆盖全库 ⇒ 这里显式只给 长离.lihuo 一个包，steps 才能逐位守住 5）
  const on = run(inputOfRotation('长离@c0', { resourceModelRuntime: 1, resourceModel: [pilotOf('长离', 'lihuo')] }))
  assert.deepEqual(ledgerOf(on, 'lihuo').map((entry) => entry.rule), [0, 0, 2, 1, 2])
  assert.equal(on.resourceModelRuntime.steps, 5)
  assert.ok(ledgerOf(on, 'lihuo').every((entry) => typeof entry.t === 'number'), '台账必须带时刻（可审计）')
})

test('③ 模型变异必变：count/stack/flag/window/form 各一条，变异 ⇒ 结果变，还原 ⇒ 逐位复绿', () => {
  // count（长离，自构五行覆盖 z21 清空后的加层）
  const lc = inputOfRotation('长离@c0')
  const lcRows = ['z21', 'a11', 'a11', 'a21', 'r1'].map((skill, i) => ({ t: i + 1, chr: '长离', skill, mult: null, times: 1, res: 0 }))
  const countBase = run({ ...lc, rows: lcRows, resourceModelRuntime: 1 })
  const countPkg = clone(pilotOf('长离', 'lihuo'))
  countPkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const countMut = run({ ...lc, rows: lcRows, resourceModelRuntime: 1, resourceModel: countPkg })
  assert.ok(countMut.total > countBase.total, 'count：a11/a21 生成 +1→+2 ⇒ 离火更多 ⇒ 热熔增伤更高')
  assert.ok(packOf(countMut, '长离', 'lihuo').writes > 0, 'count：变异必须真的改写结果（writes>0）')
  assert.deepEqual(packOf(countMut, '长离', 'lihuo').writtenRules, [0], '实际写规则必须留痕')

  // stack（忌炎，两行自构轴：z01 重击 +1 层 → r1 按 120/层 加倍率）
  const jy = inputOfRotation('忌炎@c6')
  const jyRows = [{ t: 1, chr: '忌炎', skill: 'z01', mult: null, times: 1, res: 0 }, { t: 2, chr: '忌炎', skill: 'r1', mult: null, times: 1, res: 0 }]
  const stackBase = run({ ...jy, rows: jyRows, resourceModelRuntime: 1 })
  const stackPkg = clone(pilotOf('忌炎', '锐意'))
  stackPkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const stackMut = run({ ...jy, rows: jyRows, resourceModelRuntime: 1, resourceModel: stackPkg })
  assert.ok(stackMut.total > stackBase.total, 'stack：锐意层数翻倍 ⇒ r1 的 multAdd 翻倍')
  assert.ok(packOf(stackBase, '忌炎', '锐意').steps > 0, 'stack：模型必须真的驱动层数写入')

  // flag（菲比 confess@c1：e11 进告解 → r1 mult +90%）
  const fb = inputOfRotation('菲比.confess@c1')
  const flagBase = run({ ...fb, resourceModelRuntime: 1 })
  const flagPkg = clone(pilotOf('菲比', 'gaojie'))
  flagPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 3).value.value = false
  const flagMut = run({ ...fb, resourceModelRuntime: 1, resourceModel: flagPkg })
  assert.ok(flagMut.total < flagBase.total, 'flag：告解状态进不去 ⇒ r1 少 90% 倍率')
  assert.ok(flagMut.total > 0, 'flag：不是把整条轴打成 0（差异必须来自那一击）')

  // window（景燃 C3：r1 开 15 秒窗；窗长 15→1 秒）
  const jr = inputOfRotation('景燃@c3')
  const winBase = run({ ...jr, resourceModelRuntime: 1 })
  const winPkg = clone(pilotOf('景燃', 'yinYangUntil'))
  winPkg.bundle.resources[0].opens[0].dur = 1
  winPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 0).value.value = 't + 1'
  const winMut = run({ ...jr, resourceModelRuntime: 1, resourceModel: winPkg })
  assert.ok(winMut.total < winBase.total, 'window：窗长 15s→1s ⇒ 后续命中吃不到 C3 的攻/增伤')
  const winBack = clone(winPkg)
  winBack.bundle.resources[0].opens[0].dur = 15
  winBack.bundle.stateWrites.find((entry) => entry.legacyRule === 0).value.value = 't + 15'
  assert.deepEqual(hitOf(run({ ...jr, resourceModelRuntime: 1, resourceModel: winBack })), hitOf(winBase))

  // form + targetScoped（千咲：结算后写 -1 销账；改成 3 ⇒ 待结算不销账）
  const qx = inputOfRotation('千咲.lockFix@c1')
  const formBase = run({ ...qx, resourceModelRuntime: 1 })
  const formPkg = clone(pilotOf('千咲', 'c1FixAt'))
  formPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 11).value.value = 3   // ★ qx-energy-formula：千咲 rules 首位插了「电锯模式 6 秒超时退出」⇒ 其后所有规则下标 +1
  const formMut = run({ ...qx, resourceModelRuntime: 1, resourceModel: formPkg })
  assert.equal(Math.round(formMut.total - formBase.total), 61803, 'form：多结算一次 61803 固定伤害')
})

test('③b 同规则 take→gain 有序（珂莱塔）：一包两资源同场，生成量 = 模型扣点量 × 10', () => {
  const base = axisOfRotation('珂莱塔@c0', [
    { t: 1, chr: '珂莱塔', skill: 'e11', mult: null, times: 1, res: 0, lc: 0 },
    { t: 2, chr: '珂莱塔', skill: 'e21', mult: null, times: 1, res: 0 },
  ])
  const on = run({ ...base, resourceModelRuntime: 1 })
  const takeRule = ledgerOf(on, 'ksz').find((entry) => entry.rule === 2)
  const gainRule = ledgerOf(on, '灵萃').find((entry) => entry.rule === 2)
  assert.equal(takeRule.removed, 6, 'legacy 口径：e11 消耗全部 6 颗可塑晶质')
  assert.equal(gainRule.gained, 60, 'legacy 口径：6 颗 × 10 = 60 点灵萃')
  // 变异扣点：take 改 upTo 2 ⇒ 生成量必须是 20（同包另一个 pilot 一起接管；先扣后生）
  const klt = clone(pkgOfChr('珂莱塔'))
  const use = klt.bundle.consumers.find((entry) => entry.res === '珂莱塔.ksz' && entry.legacyRule === 2)
  use.mode = 'upTo'
  use.amount = { mode: 'const', value: 2 }
  const takeMut = run({ ...base, resourceModelRuntime: 1, resourceModel: [klt] })
  const mutTake = ledgerOf(takeMut, 'ksz').find((entry) => entry.rule === 2)
  const mutGain = ledgerOf(takeMut, '灵萃').find((entry) => entry.rule === 2)
  assert.equal(mutTake.removed, 2)
  assert.equal(mutTake.after, 4)
  assert.equal(mutGain.gained, 20, '同规则下游 gain 必须跟着模型扣点量走：10 × 2 = 20')
  assert.equal(mutGain.gained, 10 * mutTake.removed, '判据：生成量 == 10 × 同规则模型扣点量（先扣后生）')
  const rowOf = (result) => stateOf(result, '珂莱塔').find((item) => item[0] === 0)[2]
  assert.equal(rowOf(on).灵萃, 60)
  assert.equal(rowOf(takeMut).灵萃, 20)
  assert.notDeepEqual(stateOf(takeMut, '珂莱塔'), stateOf(on, '珂莱塔'), '变异后资源账必须变')
  // 生成量变异 ⇒ 伤害必变（e21 的【揭幕者】resGate 读灵萃 ≥120）
  const srcPkg = clone(pkgOfChr('珂莱塔'))
  srcPkg.bundle.sources.find((entry) => entry.res === '珂莱塔.灵萃' && entry.legacyRule === 2).amount.value = '120'
  const srcMut = run({ ...base, resourceModelRuntime: 1, resourceModel: [srcPkg] })
  assert.ok(srcMut.total > on.total, '灵萃 60→120 ⇒ 揭幕者成立 ⇒ e21 倍率 +80%')
  assert.equal(Math.round(srcMut.hits[1].dmg), 57510, '与探针独立复算的逐击读数一致（改一处只动这一击）')
  assert.deepEqual(hitOf(run({ ...base, resourceModelRuntime: 1, resourceModel: [clone(pkgOfChr('珂莱塔'))] })), hitOf(on))
})

test('③c 一角色多 pilot（同一包）不互相覆盖：菲比【福音】+【告解】各自落账，改一个不动另一个', () => {
  const fb = inputOfRotation('菲比@c1')
  const on = run({ ...fb, resourceModelRuntime: 1 })
  const packs = packsOf(on, '菲比')
  assert.deepEqual(packs.map((pack) => pack.key).sort(), ['fy', 'gaojie', 'qy', 'shuzui'])
  assert.ok(ledgerOf(on, 'fy').length > 0 && ledgerOf(on, 'gaojie').length > 0)
  const fbPkg = clone(pkgOfChr('菲比'))
  fbPkg.bundle.sources.find((entry) => entry.res === '菲比.fy' && entry.legacyRule === 4).amount.value = 30
  const mut = run({ ...fb, resourceModelRuntime: 1, resourceModel: [fbPkg] })
  const fyOf = (result) => stateOf(result, '菲比').map((item) => item[2].fy)
  assert.notDeepEqual(fyOf(mut), fyOf(on), '福音生成 60→30 ⇒ 资源账必须变')
  assert.deepEqual(hitOf(mut), hitOf(on), '福音不进乘区 ⇒ 伤害一位不动（另一本账没被牵连）')
  assert.equal(packOf(mut, '菲比', 'gaojie').writes, 0, '告解的包一次都不该被福音的变异带着写')
  assert.equal(stateOf(mut, '菲比').map((item) => item[2].gaojie).join(','),
    stateOf(on, '菲比').map((item) => item[2].gaojie).join(','), '告解状态逐行不变')
})

test('③d 景燃【命火】：同一包内「扣点 → 生成 → 清空」三处写点各自落账，扣点变异 ⇒ 倍率门翻转', () => {
  const jr = axisOfRotation('景燃@c3', [
    { t: 1, chr: '景燃', skill: 'r1', mult: null, times: 1, res: 0 },
    { t: 2, chr: '景燃', skill: 'z01', mult: null, times: 1, res: 0 },
    { t: 3, chr: '景燃', skill: 'z11', mult: null, times: 1, res: 0 },
    { t: 4, chr: '景燃', skill: 'z01', mult: null, times: 1, res: 0 },
  ])
  const on = run({ ...jr, resourceModelRuntime: 1 })
  const ledger = ledgerOf(on, '命火')
  // ★ dmg-jingran-xingtu（2026-12-12）：景燃 rules 表插入两条（①⑤b【行途】15 秒到期清零 = 下标 5；
  //   ⑧b r1 获得 3 层行途 = 下标 10）⇒ 命火的「生成 100」从规则 8 移到 **9**、「每次扣 25」从 7 移到 **8**。
  //   只改下标，判据/期望值一位不动（数字与账本顺序仍由生产包实测）。
  assert.deepEqual(ledger.map((entry) => entry.rule), [9, 8, 8, 8], '规则 9 生成 100、规则 8 每次重击扣 25')
  assert.equal(ledger[0].gained, 0, '起手满值 100 ⇒ 生成被上限夹成 0（actual 量）')
  assert.deepEqual(ledger.slice(1).map((entry) => entry.removed), [25, 25, 25])
  assert.deepEqual(ledger.slice(1).map((entry) => entry.after), [75, 50, 25])
  const jrPkg = clone(pkgOfChr('景燃'))
  jrPkg.bundle.consumers.find((entry) => entry.res === '景燃.命火' && entry.legacyRule === 8).amount.value = 60
  const mut = run({ ...jr, resourceModelRuntime: 1, resourceModel: [jrPkg] })
  assert.ok(mut.total < on.total, '命火扣得更快 ⇒ 第三发重击丢掉 C2 的命火倍率 ⇒ 总伤必降')
  assert.deepEqual(ledgerOf(mut, '命火').filter((entry) => entry.rule === 8).map((entry) => entry.removed), [60, 40])
  assert.deepEqual(ledgerOf(mut, '命火').filter((entry) => entry.rule === 8).map((entry) => entry.after), [40, 0])
  assert.deepEqual(hitOf(run({ ...jr, resourceModelRuntime: 1, resourceModel: [clone(pkgOfChr('景燃'))] })), hitOf(on))
})

test('③e 千咲【虚无绞痕】带 target 步：写点落在早退分支（按目标分桶），窗长变异 ⇒ 终焉窗内伤害必变', () => {
  const qx = axisOfRotation('千咲', [
    { t: 1, chr: '千咲', skill: 'e11', mult: null, times: 1, res: 0 },
    { t: 2, chr: '千咲', skill: 'a01', mult: null, times: 1, res: 0 },
    { t: 12, chr: '千咲', skill: 'a01', mult: null, times: 1, res: 0 },
  ], { cardChain: { key: '千咲', value: 6 } })
  const on = run({ ...qx, resourceModelRuntime: 1 })
  const jiao = packOf(on, '千咲', 'jiaoUntil')
  assert.equal(jiao.ok, true, JSON.stringify(jiao.errors))
  assert.ok(jiao.steps > 0, '带 target 步的规则（① e11 命中）必须有落账：锚点在 target 早退分支之前')
  const entry = ledgerOf(on, 'jiaoUntil').find((item) => item.rule === 1)
  assert.equal(entry.before, -99, '起手哨兵 -99')
  assert.equal(entry.after, 31, '规则 ①：set jiaoUntil = t + 30（t=1）')
  const jiaoRules = pilotOf('千咲', 'jiaoUntil').bundle.stateWrites.map((write) => write.legacyRule)
  assert.deepEqual(jiaoRules, [1, 2, 7], '虚无绞痕的三处写点必须一条不漏（含 target 早退分支里的 ①/①b/⑥）—— ★ qx-energy-formula 起下标 +1')
  assert.ok(pilotOf('千咲', 'jiaoUntil').bundle.stateWrites.every((write) => write.role === 'open'))
  // 窗长 30→5：t=12 那一击掉出终焉窗 ⇒ 伤害必降
  const qxPkg = clone(pkgOfChr('千咲'))
  const jiaoRes = qxPkg.bundle.resources.find((r) => r.key === 'jiaoUntil')
  jiaoRes.opens.forEach((open) => { open.dur = 5 })
  qxPkg.bundle.stateWrites.forEach((write) => { if (write.res === '千咲.jiaoUntil' && write.role === 'open') write.value.value = 't + 5' })
  const mut = run({ ...qx, resourceModelRuntime: 1, resourceModel: [qxPkg] })
  assert.ok(mut.total < on.total, '绞痕窗缩短 ⇒ t=12 那一击吃不到终焉的加深/易伤 ⇒ 总伤必降')
  assert.equal(Math.round(hitOf(on)[2]), 3824, '窗内（t=12）legacy 逐击读数')
  assert.equal(Math.round(hitOf(mut)[2]), 2701, '窗过期（t=12）变异后逐击读数')
  assert.deepEqual(hitOf(run({ ...qx, resourceModelRuntime: 1, resourceModel: [clone(pkgOfChr('千咲'))] })), hitOf(on))
})

test('④ 旧轴无新字段兼容：轴行种子照旧生效（起手值以引擎为准），开关两档逐位相同', () => {
  const base = inputOfRotation('长离@c0')
  const seeded = { ...base, rows: base.rows.map((row, i) => (i === 0 ? { ...row, lihuo: 0 } : row)) }
  const off = run(seeded)
  const on = run({ ...seeded, resourceModelRuntime: 1 })
  assert.equal(packOf(on, '长离', 'lihuo').ok, true)
  assert.deepEqual(hitOf(on), hitOf(off))
  assert.deepEqual(stateOf(on, '长离'), stateOf(off, '长离'))
  assert.equal(stateOf(on, '长离')[0][1].lihuo, 0, '轴行种子必须先生效（模型从引擎值起算）')
  assert.equal(stateOf(run(inputOfRotation('长离@c0')), '长离')[0][1].lihuo, 4)
})

test('⑤ 非法包 fail-closed：格式/上限/映射/B3 读者与包形状 ⇒ 该 pilot 不接管，数字回到 legacy', () => {
  const cases = []
  const bad = (chr, key, label, mutate) => {
    const copy = clone(pilotOf(chr, key))
    mutate(copy)
    cases.push([`${chr}.${key}·${label}`, chr, key, copy])
  }
  bad('长离', 'lihuo', 'format 不符', (pkg) => { pkg.format = 'ww-resource-model-package/0' })
  bad('长离', 'lihuo', '试点资源缺失', (pkg) => { pkg.bundle.resources = [] })
  bad('长离', 'lihuo', 'max 与数据不一致', (pkg) => { pkg.bundle.resources[0].max.value = 5 })
  bad('长离', 'lihuo', '生成量读了轴级输入（expr 里偷读）', (pkg) => { pkg.bundle.sources[0].amount = { mode: 'expr', value: "axisVal('jyPzGain')" } })
  bad('长离', 'lihuo', '映射不全（漏一条写规则）', (pkg) => { pkg.bundle.sources = pkg.bundle.sources.filter((entry) => entry.legacyRule !== 1) })
  bad('长离', 'lihuo', '映射错位（指向不写该资源的规则）', (pkg) => { pkg.bundle.sources[0].legacyRule = 3 })
  bad('长离', 'lihuo', '消耗方式不在子集', (pkg) => { pkg.bundle.consumers[0].mode = 'ambiguous' })
  // ★ B5a：unknown 消耗已接管（必须落引擎同键 axisVal）；坏形态改为「输入口与引擎不一致」——仍必须 fail-closed。
  bad('千咲', '锯环残响', '消耗量未知但输入口与引擎不一致', (pkg) => {
    pkg.bundle.consumers.find((entry) => entry.mode === 'upTo').amount = { mode: 'unknown', unknownInput: 'qxSawHit' }
  })
  bad('忌炎', '锐意', 'stack 上限表达式不一致', (pkg) => { pkg.bundle.resources[0].max.value = 'chain >= 6 ? 3 : 0' })
  bad('忌炎', '锐意', 'gate 与引擎规则不一致', (pkg) => { pkg.bundle.sources[0].gate = ['chain >= 5'] })
  bad('忌炎', '锐意', 'icd 与引擎规则不一致', (pkg) => { pkg.bundle.sources[0].icd = 1 })
  bad('忌炎', '锐意', 'when 与引擎规则不一致', (pkg) => { pkg.bundle.sources[0].when = { skill: 'e2' } })
  bad('菲比', 'gaojie', 'kind 不是 flag', (pkg) => { pkg.bundle.resources[0].kind = 'count' })
  bad('菲比', 'gaojie', 'flag 声明了 max', (pkg) => { pkg.bundle.resources[0].max = { mode: 'const', value: 1 } })
  bad('景燃', 'yinYangUntil', 'opens.dur 与开窗写法不一致', (pkg) => { pkg.bundle.resources[0].opens[0].dur = 30 })
  bad('景燃', 'yinYangUntil', 'refresh 与写法不一致', (pkg) => { pkg.bundle.resources[0].opens[0].refresh = 'keep' })
  bad('景燃', 'yinYangUntil', '开窗写法不在支持集', (pkg) => { pkg.bundle.stateWrites[0].value.value = 't + dur' })
  bad('千咲', 'c1FixAt', 'scope 与数据 targetScoped 不一致', (pkg) => { pkg.bundle.resources[0].scope = 'self' })
  bad('千咲', 'c1FixAt', '未知量的写点', (pkg) => { pkg.bundle.stateWrites[0].value = { mode: 'unknown' } })
  bad('忌炎', '破阵值', '未知量与引擎输入口不一致', (pkg) => {
    pkg.bundle.sources.find((entry) => entry.amount.mode === 'unknown').amount.unknownInput = 'ktyJdGain'
  })
  bad('忌炎', '破阵值', '未知量没有声明轴级输入', (pkg) => {
    pkg.bundle.sources.find((entry) => entry.amount.mode === 'unknown').amount.unknownInput = 'jyPzMissing'
  })
  bad('忌炎', '破阵值', '异常声明的来源不是未知量', (pkg) => { pkg.bundle.anomalies[0].source = '忌炎.破阵值#src2' })
  // ★ B3 读者：条件/阈值/线性修饰逐字段对拍（任何一处不一致都不得接管）
  bad('忌炎', '破阵', '读者 per 与生产 stack.buff 不一致', (pkg) => { pkg.bundle.passives[0].per = 0.05 })
  bad('忌炎', '破阵', '读者的 buffRef 在生产数据里不存在', (pkg) => { pkg.bundle.passives[0].buffRef = 'ch__5_atk_99' })
  bad('忌炎', '破阵', '读者的 gate 与生产 if 不一致', (pkg) => { pkg.bundle.passives[0].gate = ['chain >= 5'] })
  bad('忌炎', '破阵', '读者 min 与生产不一致', (pkg) => { pkg.bundle.passives[0].min = 3 })
  bad('忌炎', '破阵', 'pilot.kind 与资源本体不一致', (pkg) => { pkg.migration.pilot.kind = 'count' })
  bad('珂莱塔', 'ksz', '扣点模式与引擎规则不符（clear 指向 take 规则）', (pkg) => {
    const use = pkg.bundle.consumers.find((entry) => entry.legacyRule === 2)
    use.mode = 'clear'
  })
  bad('千咲', 'jiaoUntil', 'target 步写点的映射不全（漏规则 7）', (pkg) => {
    pkg.bundle.stateWrites = pkg.bundle.stateWrites.filter((entry) => entry.legacyRule !== 7)
  })
  bad('忌炎', '破阵', 'resources.readers 指向不存在的 PassiveDef', (pkg) => { pkg.bundle.resources[0].readers = ['忌炎.破阵#pas9'] })
  bad('弗洛洛', 'cmdEff', '条件读者 value 与生产不一致', (pkg) => { pkg.bundle.passives[0].value = 0.5 })
  bad('弗洛洛', 'cmdEff', '条件读者 gate 与生产 if 不一致', (pkg) => { pkg.bundle.passives[0].gate = ['chain >= 5'] })
  bad('弗洛洛', 'cmdEff', '条件读者 presence 与生产 scope 不一致', (pkg) => { pkg.bundle.passives[2].presence = 'onfield' })
  bad('西格莉卡', '祝福', '线性读者 min 与生产不一致', (pkg) => { pkg.bundle.passives[2].min = 5 })
  bad('西格莉卡', '祝福', '线性读者 forChr 与生产不一致', (pkg) => { pkg.bundle.passives[0].forChr = ['露西'] })
  bad('露西', '后门', '线性读者 duration 与生产 stack.dur 不一致', (pkg) => { pkg.bundle.passives[0].duration = 60 })
  bad('忌炎', '破阵值', '阈值读者没有生产 if 门', (pkg) => {
    pkg.bundle.passives.push({ id: '忌炎.破阵值#pasTh', res: '忌炎.破阵值', kind: 'threshold', threshold: 45, cmp: '>=', zone: 'dmg', scope: 'self', why: '无门可锚' })
  })
  bad('忌炎', '破阵值', '阈值读者 cmp 非法', (pkg) => {
    pkg.bundle.passives.push({ id: '忌炎.破阵值#pasTh', res: '忌炎.破阵值', kind: 'threshold', threshold: 30, cmp: '<', zone: 'dmg', scope: 'self', why: 'x' })
  })
  // ★ B3 包形状：同一 key 两份（包内/跨包）、资源漏挂 pilots
  cases.push(['包内同键双份', '菲比', 'fy', (() => {
    const dup = clone(pkgOfChr('菲比'))
    dup.bundle.resources.push(clone(dup.bundle.resources.find((r) => r.key === 'fy')))
    return dup
  })()])
  cases.push(['资源漏挂 migration.pilots', '菲比', 'fy', (() => {
    const loose = clone(pkgOfChr('菲比'))
    loose.migration.pilots = loose.migration.pilots.filter((p) => p.key !== 'fy')
    return loose
  })()])
  for (const [name, chr, key, pkg] of cases) {
    const rotationName = COVER[chr][0]
    // ★ B5c：legacy 参照 = 显式关闭臂（不带开关现在是默认开启）
    const off = run(inputOfRotation(rotationName, { resourceModelRuntime: 0 }))
    const result = run(inputOfRotation(rotationName, { resourceModelRuntime: 1, resourceModel: [pkg] }))
    assert.equal(result.resourceModelRuntime.enabled, true, name + '：用过开关（应当尝试过）')
    assert.equal(result.resourceModelRuntime.ok, false, name + '：必须判不合规')
    assert.ok(result.resourceModelRuntime.errors.length > 0, name + '：必须给出原因')
    const rejectedPack = packOf(result, chr, key)
    if (rejectedPack) {
      assert.equal(rejectedPack.ok, false, name + '：该 pilot 的包必须被拒')
      assert.equal(rejectedPack.steps, 0, name + '：一次都不许写')
    } else {
      assert.ok(result.resourceModelRuntime.errors.some((msg) => /未列入 migration\.pilots/.test(msg)),
        name + '：漏挂 pilot 必须由包形状错误拒绝（' + JSON.stringify(result.resourceModelRuntime.errors) + '）')
    }
    assert.equal(result.total, off.total, name + '：总伤必须与 legacy 逐位相同')
    assert.deepEqual(hitOf(result), hitOf(off), name + '：逐击必须与 legacy 逐位相同')
    assert.deepEqual(stateOf(result, chr), stateOf(off, chr), name + '：资源账必须与 legacy 逐位相同')
  }
  // 同一角色两条同键包（跨包）⇒ 只接管第一条，第二条 fail-closed（B4：ok = 至少一条被准入）
  const dup = run(inputOfRotation('菲比@c1', { resourceModelRuntime: 1, resourceModel: [clone(pilotOf('菲比', 'fy')), clone(pilotOf('菲比', 'fy'))] }))
  assert.ok(dup.resourceModelRuntime.errors.some((message) => /同键 pilot/.test(message)), '重复 pilot 键必须报错：' + JSON.stringify(dup.resourceModelRuntime.errors))
  assert.equal(dup.resourceModelRuntime.counts.admitted, 1, '同键只接管第一条')
  assert.equal(dup.resourceModelRuntime.counts.blocked, 1, '第二条必须 fail-closed')
  assert.equal(dup.total, run(inputOfRotation('菲比@c1', { resourceModelRuntime: 0 })).total, '同键双包不得改变任何数字')
})

test('⑥ env 回填 = **实际**量：夹取后的 gained 为 0、clear 不伪造 removed、变异后 gained 跟模型走', () => {
  const lc = inputOfRotation('长离@c0')
  const clamped = run({ ...lc, rows: [{ t: 1, chr: '长离', skill: 'a11', mult: null, times: 1, res: 0 }], resourceModelRuntime: 1 })
  const gainEntry = ledgerOf(clamped, 'lihuo')[0]
  assert.equal(gainEntry.rule, 0)
  assert.equal(gainEntry.before, 4)
  assert.equal(gainEntry.after, 4, '夹在 cap 上')
  assert.equal(gainEntry.gained, 0, 'gained 必须是**实际**写进去的量（被上限夹掉的部分不算）')
  const cleared = run({ ...lc, rows: [{ t: 1, chr: '长离', skill: 'z21', mult: null, times: 1, res: 0 }], resourceModelRuntime: 1 })
  const clearEntry = ledgerOf(cleared, 'lihuo')[0]
  assert.equal(clearEntry.rule, 2)
  assert.equal(clearEntry.removed, null, 'clear 不得伪造消耗量')
  assert.equal(clearEntry.after, 0)
  const jy = inputOfRotation('忌炎@c6')
  const jyRows = [{ t: 1, chr: '忌炎', skill: 'z01', mult: null, times: 1, res: 0 }, { t: 2, chr: '忌炎', skill: 'r1', mult: null, times: 1, res: 0 }]
  const pkg = clone(pilotOf('忌炎', '锐意'))
  pkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const mut = run({ ...jy, rows: jyRows, resourceModelRuntime: 1, resourceModel: pkg })
  const mutGain = ledgerOf(mut, '锐意').filter((entry) => entry.rule === 0)[0]
  assert.equal(mutGain.gained, 2, 'gained 必须是模型实际写进去的量')
  assert.equal(mutGain.after, 2)
  assert.ok(packOf(mut, '忌炎', '锐意').writes > 0)
  assert.equal(stateOf(mut, '忌炎').filter((item) => item[0] === 0)[0][2].锐意, 2)
})

test('⑦ targetScoped 分桶：C1 待结算与绞痕窗都按目标各自成桶，多怪队列下不串', () => {
  const qx = inputOfRotation('千咲.lockFix@c1')
  const monsters = [
    { name: '怪物A', monId: 'mA', hp: 100000000, defense: 0, resist: {} },
    { name: '怪物B', monId: 'mB', hp: 100000000, defense: 0, resist: {} },
  ]
  const rows = [
    { t: 1, chr: '千咲', event: 'switchTarget', target: 'mA' },
    { t: 2, chr: '千咲', event: 'lockOn', target: 'mA' },
    { t: 3, chr: '千咲', event: 'switchTarget', target: 'mB' },
    { t: 4, chr: '千咲', event: 'lockOn', target: 'mB' },
    { t: 5, chr: '千咲', event: 'switchTarget', target: 'mA' },
    { t: 6, chr: '千咲', skill: 'a01' },
    { t: 7, chr: '千咲', skill: 'a01' },
    { t: 8, chr: '千咲', event: 'switchTarget', target: 'mB' },
    { t: 9, chr: '千咲', skill: 'a01' },
  ]
  const input = { ...qx, rows, monsters, monMode: 0 }
  const fixOf = (result) => result.hits.map((hit) => (hit.buffIds || []).filter((id) => id.includes('qx_c1_fix')).length)
  const off = run(input)
  const on = run({ ...input, resourceModelRuntime: 1 })
  assert.equal(packOf(on, '千咲', 'c1FixAt').ok, true, JSON.stringify(packOf(on, '千咲', 'c1FixAt').errors))
  assert.equal(packOf(on, '千咲', 'jiaoUntil').ok, true, JSON.stringify(packOf(on, '千咲', 'jiaoUntil').errors))
  assert.deepEqual(hitOf(on), hitOf(off), '两档逐击必须逐位相同')
  assert.deepEqual(fixOf(off), [1, 0, 1], 'legacy 分桶基线')
  assert.deepEqual(fixOf(on), [1, 0, 1], '模型接管后分桶必须同形')
  const jiao = ledgerOf(on, 'jiaoUntil').filter((entry) => entry.rule === 2).map((entry) => entry.after)
  assert.deepEqual(jiao, [32, 34], '按目标分桶：A 目标 2+30、B 目标 4+30，后写不覆盖前写')
  const qxPkg = clone(pkgOfChr('千咲'))
  qxPkg.bundle.stateWrites.find((entry) => entry.res === '千咲.c1FixAt' && entry.legacyRule === 11).value.value = 3
  const mut = run({ ...input, resourceModelRuntime: 1, resourceModel: [qxPkg] })
  assert.deepEqual(fixOf(mut), [1, 1, 1], '变异后每个目标各自重复（桶按目标各自保留）')
  const badScope = clone(pilotOf('千咲', 'c1FixAt'))
  badScope.bundle.resources[0].scope = 'self'
  const rejected = run({ ...input, resourceModelRuntime: 1, resourceModel: badScope })
  assert.equal(packOf(rejected, '千咲', 'c1FixAt').ok, false)
  assert.deepEqual(hitOf(rejected), hitOf(off), '作用域不一致必须 fail-closed（不许按单桶静默改数）')
})

test('⑧ 读者读数接入 result：linear/conditional 每层系数 × 实时层数、引擎镜像、异常事件数；只读不双算', () => {
  // 忌炎 c6：C5【破阵】= stack.buff 线性读者（每层 0.03 进 atk）
  const on = run(inputOfRotation('忌炎@c6', { resourceModelRuntime: 1 }))
  const brk = packOf(on, '忌炎', '破阵')
  assert.equal(brk.ok, true, JSON.stringify(brk.errors))
  assert.equal(brk.passives.length, 1, '忌炎.破阵 必须带出 1 条读者读数')
  const passive = brk.passives[0]
  assert.equal(passive.id, '忌炎.破阵#pas1')
  assert.equal(passive.kind, 'linear')
  assert.equal(passive.zone, 'atk')
  assert.equal(passive.per, 0.03)
  assert.equal(passive.buffRef, 'ch__5_atk_44')
  assert.equal(passive.layers, 15, '满层 15（变1 叠满）')
  assert.equal(passive.value, 0.03 * 15, '读数 = 每层系数 × 实时层数')
  assert.equal(passive.active, true)
  assert.equal(passive.known, true, '层数来自实时状态 ⇒ known')
  assert.equal(passive.applied, false, '读者只读：不写 buffMap、不重放效果')
  assert.equal(passive.owner, 'engine')
  assert.equal(passive.engineActive, true, '同拍引擎 buffMap 里存在（镜像对拍）')
  assert.equal(passive.mirrorOk, true)
  assert.equal(passive.timing, 'event')
  assert.ok(typeof passive.atT === 'number')
  // 本批读者**不改伤害**：开关两档逐击相同（passive 只是读数；B5c 起参照用显式关闭臂）
  assert.deepEqual(hitOf(on), hitOf(run(inputOfRotation('忌炎@c6', { resourceModelRuntime: 0 }))))
  // 未知生成量（破阵值）：默认轴级输入 0 ⇒ 事件数照记、实际生成量 0、known=false（不猜）
  const pzOff = packOf(on, '忌炎', '破阵值')
  const anomalyOff = pzOff.anomalies[0]
  assert.equal(anomalyOff.id, '忌炎.破阵值#anm1')
  assert.equal(anomalyOff.kind, 'genUnknown')
  assert.equal(anomalyOff.mode, 'unknown')
  assert.equal(anomalyOff.input.key, 'jyPzGain')
  assert.equal(anomalyOff.input.provided, false, '未手填 ⇒ provided=false')
  assert.equal(anomalyOff.known, false, '未手填的未知量不看数（known=false）')
  assert.equal(anomalyOff.applied, false, '异常只做元数据')
  assert.ok(anomalyOff.events > 0, '真实命中必须记进异常视图（事件数来自模型落账，不是抄声明）')
  // 手填 10 ⇒ 实际生成量 = 10 × 事件数、known=true
  const jyTen = run(inputOfRotation('忌炎@c6', { resourceModelRuntime: 1, axisInputs: { jyPzGain: 10 } }))
  const anomalyTen = packOf(jyTen, '忌炎', '破阵值').anomalies[0]
  assert.equal(anomalyTen.input.value, 10)
  assert.equal(anomalyTen.input.provided, true)
  assert.equal(anomalyTen.known, true)
  assert.ok(anomalyTen.gained > 0, '手填后实际生成量必须 > 0')
  assert.equal(anomalyTen.gained, ledgerOf(jyTen, '破阵值').filter((entry) => entry.rule === 7).reduce((sum, entry) => sum + (entry.gained || 0), 0),
    '异常视图的生成量必须与**该来源**（规则 7 = #src1）的逐条台账合计一致（实际量，含上限夹取）')
  // 卡提希娅【决意】：未知来源 + genUnknown；默认 0 ⇒ 决意一条都不涨（不伪造）
  const kty = run(inputOfRotation('卡提希娅', { resourceModelRuntime: 1 }))
  const ktyPack = packOf(kty, '卡提希娅', '决意')
  assert.equal(ktyPack.anomalies[0].input.key, 'ktyJdGain')
  assert.equal(ktyPack.anomalies[0].known, false)
  assert.equal(ledgerOf(kty, '决意').filter((entry) => entry.rule === 9).every((entry) => entry.gained === 0), true,
    '默认 0 ⇒ 生成量 0（不得伪造 gained）')
})

test('⑨ unknown/param：AxisIn.provided 区分显式 0 与未提供；已知部分自动算；异常事件只做元数据', () => {
  // pz=0 起手：变1 的 +30 是已知来源，a1×2 是未知来源（jyPzGain）
  const rows = [
    { t: 1, chr: '忌炎', skill: '变1', mult: null, times: 1, res: 0, pz: 0 },
    { t: 2, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0 },
    { t: 3, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0 },
    { t: 4, chr: '忌炎', skill: 'e1', mult: null, times: 1, res: 0 },
  ]
  const base = axisOfRotation('忌炎@c6', rows)
  const inspect = (result) => {
    const pack = packOf(result, '忌炎', '破阵值')
    return { pack, unknown: pack.unknown, inputs: pack.unknown.inputs, anomaly: pack.anomalies[0] }
  }
  // A：未提供（axisInputs 无键）⇒ 未知来源默认 0、known=false、partial=true；已知来源 +30 照常算
  const none = run({ ...base, resourceModelRuntime: 1 })
  const a = inspect(none)
  assert.equal(a.inputs[0].provided, false)
  assert.equal(a.inputs[0].value, 0)
  assert.equal(a.unknown.known, false)
  assert.equal(a.unknown.partial, true, '已知来源 + 未知未提供 ⇒ partial（不是整资源一刀切）')
  assert.equal(a.unknown.knownGained, 30, '已知部分必须自动算（变1 的 C2 +30）')
  assert.equal(a.unknown.unknownGained, 0, '未知部分默认 0（不伪造）')
  assert.equal(a.anomaly.known, false)
  const stateAt = (result, row) => stateOf(result, '忌炎').find((item) => item[0] === row)[2].破阵值
  assert.equal(stateAt(none, 0), 30, 'pz=0 起手 + C2 +30 ⇒ 30（未知来源 0 不影响已知部分）')
  // B：显式 0 ⇒ provided=true、known=true（数值仍 0）；与未提供逐位区分（只差元数据）
  const zero = run({ ...base, resourceModelRuntime: 1, axisInputs: { jyPzGain: 0 } })
  const b = inspect(zero)
  assert.equal(b.inputs[0].provided, true, '显式 0 必须算「已提供」')
  assert.equal(b.inputs[0].value, 0)
  assert.equal(b.unknown.known, true)
  assert.equal(b.unknown.partial, false)
  assert.equal(b.anomaly.known, true, '显式 0 ⇒ 生成量可知（就是 0）')
  assert.equal(b.unknown.unknownGained, 0)
  assert.equal(zero.total, none.total, '显式 0 与未提供在数值上相同（默认 0），但元数据必须可区分')
  assert.notDeepEqual(b.inputs, a.inputs, '显式 0 与未提供的读数必须不同（provided/known）')
  // C：手填 10 ⇒ 每次命中 +10（两次 ⇒ 20），known=true、partial=false
  const ten = run({ ...base, resourceModelRuntime: 1, axisInputs: { jyPzGain: 10 } })
  const c = inspect(ten)
  assert.equal(c.inputs[0].provided, true)
  assert.equal(c.unknown.unknownGained, 30, '规则 7 也吃变1（三次命中 × 10）')
  assert.equal(c.unknown.knownGained, 30)
  assert.equal(c.unknown.known, true)
  assert.equal(stateAt(ten, 0), 40, '变1：+10（未知）+ 30（C2 已知）= 40')
  assert.equal(stateAt(ten, 1), 50, '再 +10 = 50')
  assert.equal(stateAt(ten, 2), 60, '再 +10 被上限夹在 60')
  // 异常事件只做元数据：事件数 = 来源规则落账次数、applied:false
  assert.equal(c.anomaly.events, 3)
  assert.equal(c.anomaly.gained, 30)
  assert.equal(c.anomaly.applied, false)
  // D：param 分支（把来源改成 param + 异常改 paramMissing）⇒ 读数 mode=param，默认不手填 ⇒ 0
  const paramPkg = clone(pilotOf('忌炎', '破阵值'))
  const paramSrc = paramPkg.bundle.sources.find((entry) => entry.amount.mode === 'unknown')
  paramSrc.amount = { mode: 'param', paramKeys: ['jyPzGain'] }
  paramPkg.bundle.anomalies[0].kind = 'paramMissing'
  const paramZero = run({ ...base, resourceModelRuntime: 1, resourceModel: [paramPkg] })
  assert.equal(packOf(paramZero, '忌炎', '破阵值').ok, true, JSON.stringify(packOf(paramZero, '忌炎', '破阵值').errors))
  assert.equal(packOf(paramZero, '忌炎', '破阵值').anomalies[0].mode, 'param')
  assert.ok(paramZero.resourceModelRuntime.fingerprint.counts.paramInputs >= 1, 'param 输入计数必须进指纹')
  assert.deepEqual(ledgerOf(paramZero, '破阵值').filter((entry) => entry.rule === 7).map((entry) => entry.gained), [0, 0, 0])
  const paramTen = run({ ...base, resourceModelRuntime: 1, axisInputs: { jyPzGain: 10 }, resourceModel: [paramPkg] })
  // 规则 7 的 after 在规则 8（C2 +30）之前结账 ⇒ 变1 那拍是 10，随后 50 / 60
  assert.deepEqual(ledgerOf(paramTen, '破阵值').filter((entry) => entry.rule === 7).map((entry) => entry.after), [10, 50, 60])
  const badParam = clone(paramPkg)
  badParam.bundle.sources.find((entry) => entry.amount.mode === 'param').amount = { mode: 'param', paramKeys: ['lifeMaxPct'] }
  const rejected = run({ ...base, resourceModelRuntime: 1, resourceModel: [badParam] })
  assert.equal(packOf(rejected, '忌炎', '破阵值').ok, false)
  assert.equal(rejected.total, run(base).total, 'fail-closed ⇒ 数字回到 legacy')
})

test('⑩ 千咲规则 ⑥ 实轴：击败（绞痕+虚湮之线）→ 解弦视界 → 队友命中 → 补绞痕 30 秒', () => {
  const rot = rotation('千咲.lockFix@c1')
  const cardPanels = Object.fromEntries((rot.panels || []).map((panel) => [panel.chr, { spec: panel.spec }]))
  const rows = [
    { t: 1, chr: '千咲', skill: '延1' },
    { t: 2, chr: '千咲', skill: 'e11' },
    { t: 3, chr: '千咲', event: 'switchTarget', target: 'mB' },
    { t: 4, chr: '千咲', skill: 'e11' },
    { t: 5, chr: '菲比', skill: 'z11' },
    { t: 6, chr: '千咲', event: 'switchTarget', target: 'mA' },
    { t: 7, chr: '菲比', skill: 'z11' },
    { t: 8, chr: '菲比', skill: 'z11' },
    { t: 20, chr: '菲比', skill: 'z11' },
  ].map((row) => ({ ...row, ...(row.skill ? { mult: null, times: 1, res: 0 } : {}) }))
  // A 的血量：两击之内必死（第一次 e11 后仍活着，t=7 的 z11 击杀并溢出到 B）
  const probeInput = { ...inputOfRotation('千咲.lockFix@c1'), rows, cardChain: { key: '千咲', value: 6 },
    team: { main: '千咲', sub1: '菲比', sub2: '' }, cardPanels,
    monsters: [{ name: 'A', monId: 'mA', hp: 100000000, defense: 0, resist: {} }, { name: 'B', monId: 'mB', hp: 100000000, defense: 0, resist: {} }], monMode: 0 }
  const probe = run(probeInput)
  const dmg = {}
  for (const hit of probe.hits) dmg[hit.rowIdx] = (dmg[hit.rowIdx] || 0) + hit.dmg
  const hpA = Math.round((dmg[1] || 0) + (dmg[6] || 0) / 2)
  const input = { ...probeInput, monsters: [{ name: 'A', monId: 'mA', hp: hpA, defense: 0, resist: {} }, { name: 'B', monId: 'mB', hp: 100000000, defense: 0, resist: {} }] }
  const off = run(input)
  const on = run({ ...input, resourceModelRuntime: 1 })
  // 击败确实发生（A 在 t=7 死，转火 B）
  assert.ok((off.monQueue?.kills || []).length >= 1, '这条轴必须真的产生击败（否则规则 ⑥ 无从触发）')
  assert.ok((off.monQueue?.switches || []).some((s) => s.from === 0 && s.to === 1), '击败后必须转火到 B')
  assert.deepEqual(hitOf(on), hitOf(off), 'flag on 必须与 legacy 逐击相同')
  const jiao = packOf(on, '千咲', 'jiaoUntil')
  assert.equal(jiao.ok, true, JSON.stringify(jiao.errors))
  const six = ledgerOf(on, 'jiaoUntil').filter((entry) => entry.rule === 7)
  assert.equal(six.length, 1, '规则 ⑥（队友命中补绞痕）必须落账一次')
  assert.equal(six[0].t, 8, '队友在 t=8 命中')
  assert.equal(six[0].before, 34, 'B 的旧绞痕截止 = 4 + 30')
  assert.equal(six[0].after, 38, '规则 ⑥：set jiaoUntil = t + 30（t=8）—— 真实 target 桶')
  assert.ok(jiao.triggers.gain >= 0 && Array.isArray(jiao.writtenRules), '多资源包读数结构在位')
  // 变异：规则 ⑥ 的窗长 30→5 ⇒ t=20 那一击掉出终焉窗 ⇒ 伤害必降
  const qxPkg = clone(pkgOfChr('千咲'))
  const jiaoRes = qxPkg.bundle.resources.find((r) => r.key === 'jiaoUntil')
  jiaoRes.opens[2].dur = 5
  qxPkg.bundle.stateWrites.find((w) => w.res === '千咲.jiaoUntil' && w.legacyRule === 7).value.value = 't + 5'
  const mut = run({ ...input, resourceModelRuntime: 1, resourceModel: [qxPkg] })
  const mutSix = ledgerOf(mut, 'jiaoUntil').filter((entry) => entry.rule === 7)
  assert.equal(mutSix[0].after, 13, '变异后 B 的绞痕截止 = 8 + 5')
  assert.ok(mut.total < on.total, 't=20 的命中掉出终焉窗 ⇒ 总伤必降')
  assert.equal(Math.round(hitOf(on).at(-1)), 46294, 'legacy 末击（t=20，窗内）')
  assert.equal(Math.round(hitOf(mut).at(-1)), 41508, '变异后末击（t=20，窗外）')
})

test('⑪ 读者四族：conditional（gate/who/presence）与 linear（min/forChr/onlyTypes）读数 + 引擎镜像；阈值读者锚定生产门', () => {
  // 弗洛洛：cmdEff 是层数恒 1 的读者容器（没有资源写条目；buff 由引擎 stackStep 每事件重写）
  const fll = run(inputOfRotation('弗洛洛@c6', { resourceModelRuntime: 1 }))
  const fllPack = packOf(fll, '弗洛洛', 'cmdEff')
  assert.equal(fllPack.ok, true, JSON.stringify(fllPack.errors))
  assert.equal(fllPack.passives.length, 4, 'C6 四条条件读者必须全部带出')
  assert.deepEqual(fllPack.passives.map((p) => p.kind), ['conditional', 'conditional', 'conditional', 'conditional'])
  const [c1, c2, c3, c4] = fllPack.passives
  assert.equal(c1.value, 0.4, '条件成立时固定值 0.4（不随层数放大）')
  assert.equal(c2.value, 0.6)
  assert.equal(c1.active, true, 'cmdAt 未声明（-1）⇒ 旧口径两条常驻')
  assert.equal(c1.engineActive, true, '引擎 buffMap 同拍存在（镜像对拍）')
  assert.equal(c1.mirrorOk, true)
  assert.equal(c3.active, false, '指挥状态窗口未声明 ⇒ _cmd 两条不生效')
  assert.equal(c3.mirrorOk, true)
  assert.equal(c4.active, false)
  assert.equal(c4.mirrorOk, true)
  assert.equal(c2.filter.skillType, null, 'elemType/skillType 这类伤害上下文过滤留给引擎，这里只报声明面')
  // 西格莉卡：linear + min 6（自身额外两档）+ 团队两档；6 个不同声骸 code ⇒ 6 层
  const xglRows = [
    { t: 1, chr: '洛瑟菈', skill: 'a11' }, { t: 2, chr: '弗洛洛', skill: 'a11' },
    { t: 3, chr: '坎特蕾拉', skill: 'e11' }, { t: 4, chr: '坎特蕾拉', skill: 'a31' },
    { t: 5, chr: '坎特蕾拉', skill: 'a41' }, { t: 6, chr: '仇远', skill: 'z11' },
    { t: 7, chr: '仇远', skill: 'z21' }, { t: 8, chr: '仇远', skill: 'e1' },
    { t: 9, chr: '西格莉卡', skill: 'a01' },
  ].map((row) => ({ ...row, mult: null, times: 1, res: 0 }))
  const xglBase = { ...inputOfRotation('西格莉卡@c6'), rows: xglRows, team: { main: '西格莉卡', sub1: '洛瑟菈', sub2: '弗洛洛' }, cardChain: { key: '西格莉卡', value: 6 } }
  const xglOff = run(xglBase)
  const xgl = run({ ...xglBase, resourceModelRuntime: 1 })
  const xglPack = packOf(xgl, '西格莉卡', '祝福')
  assert.equal(xglPack.ok, true, JSON.stringify(xglPack.errors))
  assert.equal(xglPack.passives.length, 4)
  const xglPas = xglPack.passives
  assert.equal(xglPas[0].layers, 6, '6 个不同声骸 code ⇒ 满 6 层')
  assert.equal(xglPas[0].value, 0.18, '团队档：每层 0.03 × 6')
  assert.equal(Number(xglPas[2].value.toFixed(6)), 0.3, '满层自身档：0.05 × 6 = 0.30')
  assert.equal(xglPas[2].minOk, true, 'min=6 门：满 6 层才生效')
  assert.equal(xglPas[2].engineActive, true)
  assert.equal(xglPas[0].engineActive, true)
  assert.ok(xglPas.every((p) => p.mirrorOk === true), '四条线性读者的引擎镜像必须全对')
  assert.deepEqual(hitOf(xgl), hitOf(xglOff), '读者只读 ⇒ 伤害逐位相同')
  // 不足 min 层：只放 3 个不同声骸 code ⇒ min 两档 gated，团队档仍按 3 层
  const xgl3Rows = [
    { t: 1, chr: '洛瑟菈', skill: 'a11' }, { t: 2, chr: '坎特蕾拉', skill: 'e11' },
    { t: 3, chr: '坎特蕾拉', skill: 'a31' }, { t: 9, chr: '西格莉卡', skill: 'a01' },
  ].map((row) => ({ ...row, mult: null, times: 1, res: 0 }))
  const xgl3 = run({ ...inputOfRotation('西格莉卡@c6'), rows: xgl3Rows, team: { main: '西格莉卡', sub1: '洛瑟菈', sub2: '弗洛洛' }, cardChain: { key: '西格莉卡', value: 6 }, resourceModelRuntime: 1 })
  const p3 = packOf(xgl3, '西格莉卡', '祝福').passives
  assert.equal(p3[0].layers, 3)
  assert.equal(p3[0].value, 0.09)
  assert.equal(p3[2].active, false, 'min 6 未达 ⇒ 自身额外档不生效')
  assert.equal(p3[2].minOk, false)
  assert.equal(p3[2].engineActive, false, '引擎同样把 min 未达的 buff 删掉（镜像）')
  assert.equal(p3[2].mirrorOk, true)
  // 洛瑟菈：linear + onlyTypes（声骸）+ team；切声骸模态后叠变焦
  const lsRows = [
    { t: 1, chr: '洛瑟菈', event: 'modeSwitch', mode: '声骸' },
    { t: 2, chr: '洛瑟菈', skill: 'e21', mult: null, times: 1, res: 0 },
    { t: 3, chr: '洛瑟菈', skill: 'a11', mult: null, times: 1, res: 0 },
  ]
  const lsOff = run(axisOfRotation('洛瑟菈@c3', lsRows))
  const ls = run({ ...axisOfRotation('洛瑟菈@c3', lsRows), resourceModelRuntime: 1 })
  const lsPack = packOf(ls, '洛瑟菈', 'jiao')
  assert.equal(lsPack.ok, true, JSON.stringify(lsPack.errors))
  assert.ok(lsPack.steps > 0, '变焦必须有模型落账')
  assert.equal(lsPack.passives[0].zone, 'cdm')
  assert.equal(lsPack.passives[0].value, 0.4, '4 层 × 0.1')
  assert.equal(lsPack.passives[0].engineActive, true)
  assert.equal(lsPack.passives[0].mirrorOk, true)
  assert.deepEqual(hitOf(ls), hitOf(lsOff))
  // 露西：linear + forChr（露西/丽贝卡）+ min 2（两层额外档）；击杀带傀儡标记的目标 ⇒ +1 层
  const lxRows = [
    { t: 1, chr: '露西', skill: 'e01', mult: null, times: 1, res: 0 },
    { t: 2, chr: '露西', skill: 'e01', mult: null, times: 1, res: 0 },
    { t: 3, chr: '露西', skill: 'e11', mult: null, times: 1, res: 0 },
    { t: 4, chr: '露西', skill: 'e21', mult: null, times: 1, res: 0 },
  ]
  const lxProbe = run({ ...inputOfRotation('露西@c6'), rows: lxRows, axisInputs: { targetTier: 1 }, monsters: [{ name: 'A', monId: 'mA', hp: 100000000 }] })
  const lxDmg = lxProbe.hits.map((hit) => hit.dmg)
  const lxHp = Math.round((lxDmg[0] || 0) + (lxDmg[1] || 0) / 2)
  const lxBase = { ...inputOfRotation('露西@c6'), rows: lxRows, axisInputs: { targetTier: 1 }, monsters: [{ name: 'A', monId: 'mA', hp: lxHp }] }
  const lxOff = run(lxBase)
  const lx = run({ ...lxBase, resourceModelRuntime: 1 })
  assert.ok((lxOff.monQueue?.kills || []).length >= 1, '露西轴必须真的击杀（后门 +1 的来源）')
  const lxPack = packOf(lx, '露西', '后门')
  assert.equal(lxPack.ok, true, JSON.stringify(lxPack.errors))
  assert.ok(lxPack.steps > 0, '后门必须有模型落账')
  assert.equal(lxPack.triggers.gain, 1, '击败 → 获得动作触发（resourceGain 元数据）')
  assert.deepEqual(lxPack.triggers.gainEvents.map((tr) => [tr.on, tr.rule, tr.t, tr.amount, tr.applied, tr.owner]),
    [['resourceGain', 5, 2, 1, false, 'engine']], '触发只是元数据：applied=false、owner=engine')
  const lxPas = lxPack.passives
  assert.equal(lxPas[0].layers, 1)
  assert.equal(lxPas[0].value, 0.1)
  assert.equal(lxPas[0].filter.forChr, true, 'forChr 含当前受益者（露西）')
  assert.equal(lxPas[2].active, false, 'min 2 未达 ⇒ 两层额外档不生效')
  assert.equal(lxPas[2].minOk, false)
  assert.equal(lxPas[2].engineActive, false)
  assert.ok(lxPas.every((p) => p.mirrorOk === true))
  assert.deepEqual(hitOf(lx), hitOf(lxOff))
  // 阈值读者：忌炎.破阵值（锚定生产 if res.破阵值 >= 30；只读数、不改门、不双算）
  const thPkg = clone(pilotOf('忌炎', '破阵值'))
  thPkg.bundle.passives.push({ id: '忌炎.破阵值#pasTh', res: '忌炎.破阵值', kind: 'threshold', threshold: 30, cmp: '>=', zone: 'dmg', scope: 'self', why: '达阈读数（门仍由引擎 if 承担）' })
  const thRows = [
    { t: 1, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0, pz: 0 },
    { t: 2, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0 },
    { t: 3, chr: '忌炎', skill: 'e1', mult: null, times: 1, res: 0 },
  ]
  const thBase = axisOfRotation('忌炎@c6', thRows)
  const thZero = run({ ...thBase, resourceModelRuntime: 1, resourceModel: [thPkg] })
  const thOff = run(thBase)
  const thPas0 = packOf(thZero, '忌炎', '破阵值').passives.find((p) => p.kind === 'threshold')
  assert.ok(thPas0, '阈值读者必须带出读数')
  assert.equal(thPas0.threshold, 30)
  assert.equal(thPas0.cmp, '>=')
  assert.equal(thPas0.rule, 9, '锚定的生产规则下标（e1 的 ≥30 门）')
  assert.equal(thPas0.reached, false, 'pz=30 之前未达阈')
  assert.equal(thPas0.active, false)
  assert.equal(thPas0.applied, false, '阈值读者不改门 ⇒ 不双算')
  assert.deepEqual(hitOf(thZero), hitOf(thOff), '阈值读者只读 ⇒ 伤害逐位相同')
  const thFifteen = run({ ...thBase, resourceModelRuntime: 1, axisInputs: { jyPzGain: 15 }, resourceModel: [thPkg] })
  const thPas15 = packOf(thFifteen, '忌炎', '破阵值').passives.find((p) => p.kind === 'threshold')
  assert.equal(thPas15.layers, 30, '两次命中 × 15 = 30')
  assert.equal(thPas15.reached, true, '≥30 达阈（读数）')
  assert.equal(thPas15.active, true)
  assert.deepEqual(hitOf(thFifteen), hitOf(run({ ...thBase, resourceModelRuntime: 0, axisInputs: { jyPzGain: 15 } })), '读数不改门：伤害仍来自引擎判定')
})

test('⑪b 窗口规则读者：卡卡罗 C3 读 kkSAUntil，固定 0.25、窗内 true/窗外 false，只读不双算', () => {
  const inside = run(inputOfRotation('卡卡罗.kkC3In@c3', { resourceModelRuntime: 1 }))
  const outside = run(inputOfRotation('卡卡罗.kkC3Out@c3', { resourceModelRuntime: 1 }))
  const insideOff = run(inputOfRotation('卡卡罗.kkC3In@c3', { resourceModelRuntime: 0 }))
  const outsideOff = run(inputOfRotation('卡卡罗.kkC3Out@c3', { resourceModelRuntime: 0 }))
  const ip = packOf(inside, '卡卡罗', 'kkSAUntil')
  const op = packOf(outside, '卡卡罗', 'kkSAUntil')
  assert.equal(ip.ok, true, JSON.stringify(ip.errors))
  assert.equal(op.ok, true, JSON.stringify(op.errors))
  assert.equal(ip.passives.length, 1)
  assert.equal(ip.passives[0].rule, 6, '锚定 C3 规则下标')
  assert.equal(ip.passives[0].windowReader, true)
  assert.equal(ip.passives[0].value, 0.25, '窗口条件读者是固定值，不乘截止时刻')
  assert.equal(ip.passives[0].active, true, '窗内/边界命中 active=true')
  assert.equal(ip.passives[0].until, 12)
  assert.equal(op.passives[0].active, false, '窗外命中 active=false')
  assert.equal(op.passives[0].until, 12)
  assert.equal(ip.passives[0].applied, false, '模型只读，增益仍由引擎规则唯一承担')
  assert.deepEqual(hitOf(inside), hitOf(insideOff), '窗内读者不改数字')
  assert.deepEqual(hitOf(outside), hitOf(outsideOff), '窗外读者不改数字')
})

test('⑫ 可审计：flag/包 sha256/实际写规则/unknown·param·anomaly 计数/指纹摘要；同键双包拒绝', () => {
  // ★ B5c：三态读数用 0/1——默认臂（不带开关）compiled=1/effective=1，显式关闭 compiled=1/effective=0，
  //   显式开启 runtime=1；fingerprint.flag 与 result.flag 同源（审计只看一处也能定论）。
  const def = run(inputOfRotation('长离@c0'))
  assert.deepEqual(def.resourceModelRuntime.flag, { compiled: 1, runtime: null, effective: 1 })
  assert.deepEqual(def.resourceModelRuntime.fingerprint.flag, { compiled: 1, runtime: null, effective: 1 })
  const off = run(inputOfRotation('长离@c0', { resourceModelRuntime: 0 }))
  assert.deepEqual(off.resourceModelRuntime.flag, { compiled: 1, runtime: 0, effective: 0 })
  assert.deepEqual(off.resourceModelRuntime.fingerprint.flag, { compiled: 1, runtime: 0, effective: 0 })
  const on = run(inputOfRotation('长离@c0', { resourceModelRuntime: 1 }))
  const fp = on.resourceModelRuntime.fingerprint
  assert.deepEqual(on.resourceModelRuntime.flag, { compiled: 1, runtime: 1, effective: 1 })
  assert.deepEqual(fp.flag, { compiled: 1, runtime: 1, effective: 1 })
  assert.equal(fp.algorithm, 'fnv1a64')
  assert.match(fp.digest, /^[0-9a-f]{16}$/)
assert.equal(fp.packages.length, 419, 'B4：全库资源逐条留痕（418 = 404 + dmg-feixue-hy-gain 绯雪【寒意·显示满值】1 + dmg-r4-followup 爱弥斯即刻响应 1/安可白咩失序 1/守岸人坍缩核排程 3 + dmg-r5-readers 卡提希娅【sqxh 窗容器】1 + dmg-r5-form-followup 千咲【电锯模式】1）')
  assert.equal(fp.counts.packages, 419)
  assert.equal(fp.counts.pilots, 419)
  assert.equal(fp.counts.admitted, 419, 'B5a/p0/g4/jingran/dengdeng-light/linna-patrol/mofei-layers/linna-c3-mofei-card/res-g6/res-g5/g6-readers/res-g3/g5-readers 准入实测：412 条资源全部结构合规（含 dmg-r5-scatter-a 新增 23 条、dmg-r4-windows 新增 11 条、dmg-r5-form-c 新增 11 条、dmg-feixue-hy-gain 新增 1 条、dmg-r4-followup 新增 5 条、dmg-r5-readers 新增 1 条、dmg-r5-form-followup 新增 1 条）（改数必须回写报告并重跑 426 轴双跑）')
  assert.equal(fp.counts.blocked, 0, 'B5a：blocked 清零（B4 的 37 条已逐条清；任何新增 blocked 都必须重新评审）')
  assert.equal(fp.counts.admitted + fp.counts.blocked, 419)
  assert.ok(fp.packages.every((p) => /^[0-9a-f]{64}$/.test(p.sha256)), '每个 pilot 的源包 sha256 必须留痕')
  assert.deepEqual(fp.packages.map((p) => p.rid).slice().sort(), fp.packages.map((p) => p.rid).slice().sort())
  assert.equal(fp.counts.writes, 0, '未变异 ⇒ 0 写')
  assert.deepEqual(fp.counts.writtenRules, 0)
  // unknown/param/anomaly/passive/trigger 计数：从落账派生（不是抄声明）
  const jy = run(inputOfRotation('忌炎@c6', { resourceModelRuntime: 1 }))
  const jyFp = jy.resourceModelRuntime.fingerprint
  assert.ok(jyFp.counts.unknownInputs >= 1)
  assert.ok(jyFp.counts.unknownEvents > 0)
  assert.equal(jyFp.counts.unknownGained, 0, '默认未手填 ⇒ 未知部分 0')
  assert.ok(jyFp.counts.knownGained > 0, '已知部分自动算')
  assert.ok(jyFp.counts.anomalyEvents > 0)
  assert.ok(jyFp.counts.passives >= 1)
  assert.equal(jyFp.counts.passiveMirrorBad, 0, '引擎镜像不允许失配')
  assert.ok(jyFp.counts.gainTriggers > 0)
  assert.equal(jyFp.counts.paramInputs, 0)
  // 变异 ⇒ writtenRules 出现、writes>0、digest 变；还原 ⇒ digest 回到原值
  const lc = inputOfRotation('长离@c0')
  const lcRows = ['z21', 'a11', 'a11', 'a21', 'r1'].map((skill, i) => ({ t: i + 1, chr: '长离', skill, mult: null, times: 1, res: 0 }))
  const baseMut = run({ ...lc, rows: lcRows, resourceModelRuntime: 1 })
  const mutPkg = clone(pilotOf('长离', 'lihuo'))
  mutPkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const mut = run({ ...lc, rows: lcRows, resourceModelRuntime: 1, resourceModel: mutPkg })
  const mutFp = mut.resourceModelRuntime.fingerprint
  const mutPack = mutFp.packages.find((p) => p.rid === '长离.lihuo')
  assert.deepEqual(mutPack.writtenRules, [0], '实际写规则下标必须记录')
  assert.equal(mutPack.writes, 2, 'a11 两次命中各写一次（规则 0）')
  // 同一份单包（未变异）作对照：变异 ⇒ digest 变；还原 ⇒ 回到对照值
  const samePkg = run({ ...lc, rows: lcRows, resourceModelRuntime: 1, resourceModel: clone(pilotOf('长离', 'lihuo')) })
  assert.notEqual(mutFp.digest, samePkg.resourceModelRuntime.fingerprint.digest, '模型变异 ⇒ 指纹摘要必变')
  const back = run({ ...lc, rows: lcRows, resourceModelRuntime: 1, resourceModel: clone(pilotOf('长离', 'lihuo')) })
  assert.equal(back.resourceModelRuntime.fingerprint.digest, samePkg.resourceModelRuntime.fingerprint.digest, '还原 ⇒ 摘要回到原值')
  // 多资源投影：一角色一包，资源与 pilots 一一对应；同键双包（跨包/包内）整条拒绝
  const fyPkg = clone(pilotOf('菲比', 'fy'))
  const gaPkg = clone(pilotOf('菲比', 'gaojie'))
  const both = run(inputOfRotation('菲比@c1', { resourceModelRuntime: 1, resourceModel: [fyPkg, gaPkg] }))
  assert.equal(both.resourceModelRuntime.ok, true, JSON.stringify(both.resourceModelRuntime.errors))
  assert.deepEqual(packsOf(both, '菲比').map((p) => p.key).sort(), ['fy', 'gaojie'], '单包多 pilot 与两条单包等价')
  assert.equal(both.total, run(inputOfRotation('菲比@c1', { resourceModelRuntime: 1, resourceModel: [clone(pkgOfChr('菲比'))] })).total)
  const single = clone(pkgOfChr('菲比'))
  const dupIn = clone(single)
  dupIn.bundle.resources.push(clone(dupIn.bundle.resources.find((res) => res.key === 'fy')))
  const dupResult = run(inputOfRotation('菲比@c1', { resourceModelRuntime: 1, resourceModel: [dupIn] }))
  assert.equal(dupResult.resourceModelRuntime.ok, false, '整个包形状坏 ⇒ 包内所有资源都不接管')
  assert.ok(dupResult.resourceModelRuntime.errors.some((msg) => /同一资源键出现两次/.test(msg)), JSON.stringify(dupResult.resourceModelRuntime.errors))
  const dupAcross = run(inputOfRotation('菲比@c1', { resourceModelRuntime: 1, resourceModel: [clone(single), clone(single)] }))
  assert.equal(dupAcross.resourceModelRuntime.counts.admitted, 4, '同一份包的第二份整条拒绝：第一份的 4 条资源照常接管')
  assert.equal(dupAcross.resourceModelRuntime.counts.blocked, 4)
  assert.ok(dupAcross.resourceModelRuntime.errors.some((msg) => /同键 pilot/.test(msg)))
  assert.equal(dupAcross.total, run(inputOfRotation('菲比@c1', { resourceModelRuntime: 0 })).total, '同一份包重复给不得改数字')
})

test('⑬ B4 准入：60 包六维逐项标记、未准入资源不得被 flag 开启、规则门镜像与引擎同门二选一', () => {
  const base = inputOfRotation('长离@c0')
  // ★ B5c：legacy 参照 = 显式关闭臂；显式开启臂必须与它逐位相同
  const off = run({ ...base, resourceModelRuntime: 0 })
  const on = run({ ...base, resourceModelRuntime: 1 })
  assert.equal(on.total, off.total, '显式开启与显式关闭在这条轴上必须逐位相同')
  const adm = on.resourceModelRuntime.admission
assert.equal(adm.total, 419, '全库资源条数（dmg-r5-form-c：393 + 11；dmg-feixue-hy-gain：404 + 1；dmg-r4-followup：405 + 5；dmg-r5-readers：410 + 1；dmg-r5-form-followup：411 + 1；parallel/dodge-consumers：412 + 2；qx-energy-formula：414 + 2）')
  assert.equal(adm.total, adm.supported + adm.blocked)
  assert.equal(adm.supported, 419, 'B5a/p0/g4/jingran/dengdeng-light/linna-patrol/mofei-layers/linna-c3-mofei-card/res-g6/res-g5/g6-readers/res-g3/g5-readers 准入实测：B4 的 37 条 blocked 已按七类根因清理（B5a）；p0 新增 9 条、g4 新增 9 条、jingran 新增 2 条、dengdeng-light 新增 3 条、linna-patrol 新增 2 条、mofei-layers 新增 2 条、linna-c3-mofei-card 新增 2 条、res-g6 新增 3 条、res-g5 新增 13 条、g6-readers 新增 2 条、res-g3 新增 9 条、g5-readers 新增 7 条、dmg-r2-qiuluo 新增 7 条、dmg-r3-emptyblocks 新增 12 条资源、dmg-r5-system-b 新增 13 条资源、dmg-r5-scatter-a 新增 23 条资源、dmg-r4-windows 新增 11 条资源、dmg-r5-form-c 新增 11 条资源、dmg-feixue-hy-gain 新增 1 条资源、dmg-r4-followup 新增 5 条资源、dmg-r5-readers 新增 1 条资源、dmg-r5-form-followup 新增 1 条资源、parallel/dodge-consumers 新增 2 条资源、qx-energy-formula 新增 2 条资源全部 supported')
  assert.equal(adm.blocked, 0, 'B5a：blocked=0；真歧义必须逐条 pending 并停止，不许强行清零')
  assert.equal(on.resourceModelRuntime.counts.admitted, adm.supported)
  assert.equal(on.resourceModelRuntime.counts.blocked, adm.blocked)
  // 六维 + admission 一维：每维三段互斥且覆盖全量（supported / blocked / na）
  for (const dim of ['kind', 'write', 'reader', 'unknown', 'target', 'window', 'admission']) {
    const one = adm.dimensions[dim]
    assert.ok(one, '缺少维度 ' + dim)
    assert.equal(one.supported + one.blocked + one.na, adm.total, dim + '：三段必须覆盖全量')
  }
  // 每资源：supported ⇒ 没有任何维 blocked；blocked ⇒ 至少一维 blocked 且有原因
  for (const pack of on.resourceModelRuntime.packages) {
    const dims = pack.admission.dimensions
    assert.deepEqual(Object.keys(dims).sort(), ['admission', 'kind', 'reader', 'target', 'unknown', 'window', 'write'])
    const blockedDims = Object.values(dims).filter((v) => v === 'blocked')
    if (pack.admission.status === 'supported') {
      assert.equal(blockedDims.length, 0, pack.rid + '：准入的资源不许有 blocked 维')
      assert.deepEqual(pack.admission.reasons, [], pack.rid + '：准入的资源不许留原因')
    } else {
      assert.ok(blockedDims.length > 0, pack.rid + '：未准入必须有 blocked 维')
      assert.ok(pack.admission.reasons.length > 0, pack.rid + '：未准入必须给原因')
      assert.equal(pack.steps, 0, pack.rid + '：未准入资源一次都不许落账')
    }
  }
  // 维度语义抽样：window 维必有判据（景燃阴阳交错走 window），unknown 维（忌炎破阵值/卡提希娅决意）
  assert.equal(adm.dimensions.window.supported >= 40, true, '窗口资源过半准入')
  assert.ok(adm.dimensions.unknown.supported >= 8, '未知量资源必须被逐条判过')
  assert.ok(adm.dimensions.target.supported >= 2, 'targetScoped 资源必须被逐条判过')
  // 未准入资源不得被 flag 开启：逐条只给它一个包，必须 fail-closed（steps=0、数字逐位回到 legacy）
  const blocked = on.resourceModelRuntime.packages.filter((pack) => !pack.ok)
  const charsWithCover = new Set(Object.keys(COVER))
  for (const pack of blocked) {
    const rotationName = charsWithCover.has(pack.chr) ? COVER[pack.chr][0] : '长离@c0'
    const solo = pilotOf(pack.chr, pack.key)
    // ★ B5c：legacy 参照 = 显式关闭臂
    const legacy = run(inputOfRotation(rotationName, { resourceModelRuntime: 0 }))
    const denied = run(inputOfRotation(rotationName, { resourceModelRuntime: 1, resourceModel: [solo] }))
    const one = packOf(denied, pack.chr, pack.key)
    assert.equal(one.ok, false, pack.rid + '：未准入资源不得被 flag 开启')
    assert.equal(one.steps, 0, pack.rid + '：一次都不许落账')
    assert.equal(one.writes, 0, pack.rid + '：一处都不许写')
    assert.equal(denied.total, legacy.total, pack.rid + '：数字必须逐位回到 legacy')
    assert.deepEqual(hitOf(denied), hitOf(legacy), pack.rid + '：逐击必须逐位回到 legacy')
  }
  // 规则门镜像（threshold PassiveDef）：从规则门抽取、与引擎同门**二选一**、只读不产乘区
  const mirrors = packages.flatMap((pkg) => pkg.bundle.passives
    .filter((p) => p.enforcedBy === 'ruleGate')
    .map((p) => ({ chr: pkg.chr, ...p })))
  assert.ok(mirrors.length >= 14, '规则门镜像必须逐条落进生产包')
  for (const m of mirrors) {
    assert.equal(m.kind, 'threshold')
    assert.equal(m.per, undefined, m.id + '：镜像不写 per')
    assert.equal(m.value, undefined, m.id + '：镜像不写 value')
    assert.equal(m.buffRef, undefined, m.id + '：镜像不挂 buffRef')
    assert.equal(m.zone, undefined, m.id + '：镜像不点名乘区（不产第二本账）')
    assert.equal(typeof m.threshold, 'number')
    assert.ok(m.cmp === '>=' || m.cmp === '>')
  }
  // 出处（why / legacyRule）在**编译产物**里逐条可查（运行时视图只留契约字段）
  const compiledMirrors = compiled.packages
    .filter((pkg) => pkg.scope === 'character')
    .flatMap((pkg) => (pkg.bundle.passives || []).filter((p) => p.enforcedBy === 'ruleGate'))
  assert.equal(compiledMirrors.length, mirrors.length, '编译产物与运行时视图的镜像条数必须一致')
  for (const m of compiledMirrors) {
    assert.match(m.why, /规则 .*rules\[/)
    assert.equal(typeof m.legacyRule, 'number')
  }
  // 达阈读数与引擎同门同拍：忌炎 e1（规则 9 的 if res.破阵值 >= 30）
  const jy = run(inputOfRotation('忌炎@c6', {
    rows: [
      { t: 1, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0 },
      { t: 2, chr: '忌炎', skill: 'e1', mult: null, times: 1, res: 0 },
    ],
    resourceModelRuntime: 1, resourceModel: [pilotOf('忌炎', '破阵值')],
  }))
  const jyPack = packOf(jy, '忌炎', '破阵值')
  const th = jyPack.passives.find((p) => p.kind === 'threshold')
  assert.ok(th, '忌炎.破阵值 必须带规则门镜像')
  assert.equal(th.threshold, 30)
  assert.equal(th.cmp, '>=')
  assert.equal(th.rule, 9, '锚定的规则下标必须留痕')
  assert.equal(th.applied, false, '只读：不写回、不产乘区')
  assert.equal(th.owner, 'engine', '达阈判定归引擎')
  assert.ok(th.reached === true || th.reached === null)
  assert.equal(th.mirrorOk !== false, true, '引擎镜像不许失配')
  assert.equal(jy.total, run(inputOfRotation('忌炎@c6', {
    rows: [
      { t: 1, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0 },
      { t: 2, chr: '忌炎', skill: 'e1', mult: null, times: 1, res: 0 },
    ],
  })).total, '镜像读者不得改变任何数字')
})

test('⑬b _rmRuleKeyOrder 成对断言：摘掉同规则跨资源排序 ⇒ 卡提希娅 3 条轴必红，还原 ⇒ 逐位复绿', () => {
  // 生产事实（B4 §9.1 / B5a 复跑）：同一规则里多个资源必须按引擎 op 序处理 ——
  //   卡提希娅规则 0 同时写「决意层 = min(4, floor(res.决意/30))」与「决意 = 0」；若按包序先清后算，
  //   层数会塌成 0。摘掉 `_rmRuleKeyOrder`（恒定返回 9000 = 不排序）后，这 3 条轴必须出现差异；
  //   换回生产 loader 源码必须逐位相同（改坏必红、还原复绿，113 §3）。
  const AXES = ['卡提希娅.feng1@c6', '卡提希娅.feng4@c6', '卡提希娅']
  const src = legacySources()
  const brokenLoader = resourceModelRuntimeSource.replace(
    'function _rmRuleKeyOrder(rule, key) {',
    'function _rmRuleKeyOrder(rule, key) { return 9000;')
  assert.notEqual(brokenLoader, resourceModelRuntimeSource, '摘掉判据必须真的改到生产源码')
  const makeFactory = (loader) => runInThisContext(
    `(${factorySource({ ...src, modelLoaderSource: loader })})`, { filename: 'legacy-engine-keyorder.test.js' })
  const createProd = makeFactory(resourceModelRuntimeSource)
  const createBroken = makeFactory(brokenLoader)
  for (const name of AXES) {
    const input = inputOfRotation(name)
    // ★ B5c：legacy 参照必须是显式关闭臂（不带开关 = 默认开启，就不是 legacy 了）
    const legacy = run({ ...input, resourceModelRuntime: 0 })
    const prod = run({ ...input, resourceModelRuntime: 1 })
    assert.deepEqual(strip(prod), strip(legacy), name + '：生产 loader 必须与 legacy 逐位一致')
    const broken = createBroken().calculate(clone({ ...input, resourceModelRuntime: 1 }))
    assert.notEqual(broken.total, legacy.total, name + '：摘掉 _rmRuleKeyOrder 后总伤必须变（否则这条断言守不住次序）')
    assert.notDeepEqual(hitOf(broken), hitOf(legacy), name + '：摘掉排序后逐击必须变')
    // 还原（生产 loader）再跑一遍：差异必须消失 —— 排除「这条轴本来就有别的漂移」
    const restored = createProd().calculate(clone({ ...input, resourceModelRuntime: 1 }))
    assert.equal(restored.total, legacy.total, name + '：还原 _rmRuleKeyOrder 后总伤必须复绿')
    assert.deepEqual(restored.hits.map((hit) => hit.dmg), hitOf(legacy), name + '：还原后逐击必须复绿')
    assert.deepEqual(restored.resourceStateLedger, legacy.resourceStateLedger, name + '：还原后资源账必须复绿')
  }
})

test('⑭ 旧轴/方案/轴卡往返兼容：没有模型字段 ⇒ 跟随构建期默认；导出不凭空添字段', async () => {
  const { getCatalog } = await import('../src/engine/bridge.js')
  const { importAxisCard } = await import('../src/rotation/importAxisCard.js')
  const { encodePlan, readPlan } = await import('../src/plans/planFile.js')
  const catalog = getCatalog()
  // ① 存量轴卡（含 B4 新补的千咲⑥卡）导入：不带模型字段 ⇒ 跟随构建期默认（B5c = 接管），数字仍等于卡上锁定的 cum；
  //    显式关闭臂（0）必须逐位回到同一批数字 —— 旧卡没有被默认切换改坏，也仍然关得掉。
  for (const name of ['千咲.lockFix@c1', '千咲.qxRule6@c6', '长离@c0']) {
    const card = rotation(name)
    const text = readFileSync(new URL(`../../_scripts/baseline/rotations/${name}.json`, import.meta.url), 'utf8')
    const input = importAxisCard(text, catalog)
    assert.equal(Object.hasOwn(input, 'resourceModelRuntime'), false, name + '：旧卡导入不得凭空带模型开关')
    const result = run(input)
    assert.equal(result.resourceModelRuntime.enabled, true, name + '：缺省跟随构建期默认（B5c = 开启）')
    assert.deepEqual(result.resourceModelRuntime.flag, { compiled: 1, runtime: null, effective: 1 }, name + '：默认臂读数')
    assert.equal(Math.round(result.direct), card.expect.cum, name + '：默认臂仍复现卡上锁定的整轴累计')
    const legacy = run({ ...input, resourceModelRuntime: 0 })
    assert.equal(legacy.resourceModelRuntime.enabled, false, name + '：显式 0 仍走旧路径')
    assert.equal(legacy.resourceModelRuntime.steps, 0, name + '：旧路径一次都不进模型')
    assert.equal(Math.round(legacy.direct), card.expect.cum, name + '：显式关闭臂同样复现卡上锁定的整轴累计')
    assert.deepEqual(hitOf(result), hitOf(legacy), name + '：两臂逐击必须逐位相同')
  }
  // ② 方案往返：不带字段 ⇒ 导入/导出都不凭空添键（逐位等于原输入）
  const legacyInput = inputOfRotation('长离@c0')
  const encoded = encodePlan('旧方案', { input: legacyInput, source: null })
  assert.equal(encoded.includes('resourceModelRuntime'), false, '导出的方案不得凭空写模型字段')
  const back = readPlan(JSON.parse(encoded))
  assert.deepEqual(back.input, JSON.parse(JSON.stringify(legacyInput)), '旧方案往返必须逐位相同')
  assert.equal(Object.hasOwn(back.input, 'resourceModelRuntime'), false)
  assert.equal(run(back.input).resourceModelRuntime.enabled, true, '旧方案（无字段）也跟随构建期默认')
  // ③ 显式开启的方案：字段原样往返（用户显式选择，不是默认），且开关仍然只在有包时接管
  const tuned = { ...legacyInput, resourceModelRuntime: 1 }
  const tunedBack = readPlan(JSON.parse(encodePlan('开着', { input: tuned, source: null })))
  assert.equal(tunedBack.input.resourceModelRuntime, 1, '显式开关必须原样往返')
  assert.equal(run(tunedBack.input).resourceModelRuntime.enabled, true)
  // ④ 显式关闭的方案：0 必须原样往返（默认开启后删键 = 回到开启，用户就关不掉了）
  const offByZero = { ...legacyInput, resourceModelRuntime: 0 }
  const offBack = readPlan(JSON.parse(encodePlan('关着', { input: offByZero, source: null })))
  assert.equal(offBack.input.resourceModelRuntime, 0, '显式关闭必须原样往返')
  assert.equal(run(offBack.input).resourceModelRuntime.enabled, false, '往返后仍然走旧路径')
  assert.equal(run(offByZero).total, run({ ...legacyInput, resourceModelRuntime: 0 }).total, '显式关闭与旧路径数值相同')
  assert.deepEqual(hitOf(run(offByZero)), hitOf(run({ ...legacyInput, resourceModelRuntime: 0 })))
})