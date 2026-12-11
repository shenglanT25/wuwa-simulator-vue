import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { simulateAxis } from '../src/engine/bridge.js'
import { RESOURCE_MODEL_PILOTS, checkPackagesData, resourceModelPilotPackages } from '../build/resourceModelPackages.js'
import { RESOURCE_MODEL_PACKAGE_TEXT } from '../build/resourceModelPackagesData.js'
import { resourceModelRuntimeSource } from '../build/resourceModelRuntimeSource.js'

// ★ B2b（2026-12-12）：统一资源模型·运行时 loader 专项断言。
//
// 全部打在**生产件**上：模型包由生产编译器 `_scripts/resource-model-compile.mjs` 现编再经
// `build/resourceModelPackages.js` 投影（不是夹具副本），计算结果走生产桥
// `src/engine/bridge.js → #legacyFactory（build/nodeFactory.js → factorySource）`，
// loader 本体是注入进引擎 `window.Mech` IIFE 的那段源码（build/resourceModelRuntimeSource.js）。
// 本文件不复刻任何比较器，也不另写「模型 vs 引擎」的第二本账。
//
// 五个 pilot（kind 覆盖矩阵，每个都在主库有声明、在 baseline 有覆盖）：
//   count → 长离.lihuo（B2a 原样保留）｜stack → 忌炎.锐意（C6，每层 multAdd 120）｜
//   flag → 菲比.gaojie（告解状态，r1 mult +90%）｜window → 景燃.yinYangUntil（C3，t+15 窗内 fixAtk/elem）｜
//   form+targetScoped → 千咲.c1FixAt（61803 固定伤害的按目标待结算时刻）
//
// 八条（对应派单 ①~⑥ + B2b 新增的两件）：
//   ① flag 关闭（默认）⇒ 0 漂移：给包不给开关 / 内联包在但开关关，数字、逐击、资源账与 legacy 逐位相同；
//   ② flag 开启 ⇒ 与 legacy 逐击相同，且每条写规则都由模型驱动（steps>0）、未变异时连写口都不进（writes=0）；
//   ③ 模型变异 ⇒ 结果必变（五种 kind 各一条，含归属判据与还原复绿）；
//   ④ 旧轴无新字段兼容：真基准 rotation（含轴行种子）开关两档逐位相同；
//   ⑤ 非法包 fail-closed：格式 / kind / 上限 / 作用域 / 开窗写法 / 门 / ICD / 映射不全 ⇒ 该角色不接管；
//   ⑥ env 回填：模型改写的消耗量 = 台账实际量（ledger.removed），余量与行台账一致；
//   ⑦ targetScoped 分桶：多怪队列下每个目标各自结算一次，变异后各自重复 —— 桶不串、不清错人。
//
// 为什么不在 `_scripts/test-engine.mjs` 里跑这些功能断言：test-engine 用 `boot()` 读**未改动**的原版 HTML，
// 而 loader 的注入点在 ui-v2 工厂（原版 HTML 与 data/ 逐字节不变是 B2a/B2b 的边界）。test-engine 只守
// 「接线与默认关闭、锚点唯一、构建期内联包确定性、env 回填源码契约」（C743/C744）。

const packages = resourceModelPilotPackages()
const pilotOf = (chr) => packages.find((item) => item.chr === chr)
const clone = (value) => JSON.parse(JSON.stringify(value))
const rotation = (name) => JSON.parse(readFileSync(new URL(`../../_scripts/baseline/rotations/${name}.json`, import.meta.url), 'utf8'))

// 真基准 rotation → simulateAxis 输入：面板/链数取自卡本身（与 baseline-run 同一份数据），
// rows 只清「本行倍率/次数/消耗」三个手填字段（基准卡读数的口径，不碰技能与资源）。
function inputOfRotation(name, extra) {
  const rot = rotation(name)
  const chr = rot.chr
  const rows = rot.rows.map((item) => ({ ...item, mult: null, times: 1, res: 0 }))
  const cardPanels = Object.fromEntries((rot.panels || []).map((panel) => [panel.chr, { spec: panel.spec }]))
  return {
    version: 1, team: { main: chr, sub1: '', sub2: '' }, rows, critMode: 'expect',
    ...(Object.keys(cardPanels).length ? { cardPanels, cardChain: { key: chr, value: Number(rot.chain) || 0 } } : {}),
    ...(extra ?? {}),
  }
}
const run = (input) => simulateAxis(input)
const hits = (result) => result.hits.map((hit) => hit.dmg)
// 逐行资源快照（前值/后值），口径与 resourceStateLedger 同一份
const stateOf = (result, chr) => result.resourceStateLedger
  .filter((rec) => rec.chrName === chr)
  .map((rec) => [rec.rowIndex, rec.before?.[chr] ?? null, rec.after?.[chr] ?? null])
const packOf = (result, chr) => result.resourceModelRuntime.packages.find((item) => item.chr === chr)
const strip = (result) => {
  const copy = { ...result }
  delete copy.resourceModelRuntime
  return copy
}

// 每个 pilot 的「覆盖 rotation」：既守 0 漂移，也守 flag 开启逐击一致（每处写点至少被一条覆盖）
const COVER = {
  长离: ['长离@c0', '长离@c1', '长离@c3', '长离@c6'],
  忌炎: ['忌炎@c6', '忌炎@c0', '忌炎@c3'],
  菲比: ['菲比@c1', '菲比.confess@c1', '菲比@c0', '菲比@c3'],
  景燃: ['景燃@c3', '景燃@c6', '景燃@c0', '景燃@c1'],
  千咲: ['千咲.lockFix@c1', '千咲.lockFixOff@c1', '千咲.qxWin@c0'],
}

test('前提：五个 pilot 由生产编译器投影而来，kind 覆盖 count/stack/flag/window/form；默认关闭与内联包都是注入源码常量', () => {
  assert.equal(packages.length, 5)
  assert.deepEqual(packages.map((pkg) => pkg.migration.pilot.kind), ['count', 'stack', 'flag', 'window', 'form'])
  assert.deepEqual(packages.map((pkg) => `${pkg.chr}.${pkg.migration.pilot.key}`),
    RESOURCE_MODEL_PILOTS.map((pilot) => `${pilot.chr}.${pilot.key}`))
  for (const pkg of packages) {
    assert.equal(pkg.format, 'ww-resource-model-package/1')
    assert.equal(pkg.scope, 'character')
    assert.match(pkg.migration.pilot.sourcePackageSha256, /^[0-9a-f]{64}$/, pkg.chr + '：整包 sha256 必须留痕')
    assert.equal(pkg.bundle.resources.length, 1, pkg.chr + '：投影只留 pilot 资源')
    const rid = pkg.migration.pilot.rid
    for (const key of ['sources', 'consumers', 'stateWrites', 'passives', 'anomalies']) {
      for (const entry of pkg.bundle[key]) assert.equal(entry.res, rid, pkg.chr + '.' + key + ' 混入了非 pilot 条目')
    }
  }
  // 确定性：同一份 data/ 两次投影逐字节相同（跨进程对拍在 test-engine 的 C744）
  assert.equal(JSON.stringify(resourceModelPilotPackages()), JSON.stringify(packages))
  // 生成件必须 == 现编投影（过期就红：跑 node ui-v2/build/resourceModelPackages.js --write）
  const drift = checkPackagesData()
  assert.equal(drift.ok, true, '构建期内联包生成件已过期：node ui-v2/build/resourceModelPackages.js --write')
  assert.deepEqual(JSON.parse(RESOURCE_MODEL_PACKAGE_TEXT), packages, '内联文本必须就是这五个投影包')
  // 默认关闭是**注入源码里的常量**（构建期缺省 0），不是调用方自觉
  assert.match(resourceModelRuntimeSource, /RESOURCE_MODEL_RUNTIME_DEFAULT = 0;/)
  // 包来源 = 构建期内联：注入源码里带 RESOURCE_MODEL_PACKAGES，且五个 pilot 的 id 都在
  assert.match(resourceModelRuntimeSource, /var RESOURCE_MODEL_PACKAGES = JSON\.parse\(/)
  for (const pkg of packages) assert.ok(resourceModelRuntimeSource.includes(pkg.migration.pilot.rid), pkg.chr + '：pilot id 必须内联在源码里')
  // 浏览器不跑编译器：注入源码不得出现 node 依赖 / 编译器入口
  assert.doesNotMatch(resourceModelRuntimeSource, /\brequire\(|from ["']node:|process\.env|resource-model-compile/)
})

test('① flag 关闭（默认）：内联包在但开关关 ⇒ 0 漂移（总伤/逐击/资源账/整份结果逐位相同，loader 一次未写）', () => {
  for (const [chr, names] of Object.entries(COVER)) {
    for (const name of names) {
      const off = run(inputOfRotation(name))
      const withPackages = run(inputOfRotation(name, { resourceModel: pilotOf(chr) }))
      assert.equal(withPackages.resourceModelRuntime.enabled, false, name + '：只给包不给开关 ⇒ 不接管')
      assert.equal(withPackages.resourceModelRuntime.steps, 0, name + '：flag 关闭时模型一次都不写')
      assert.equal(withPackages.total, off.total, name + '：总伤必须逐位相同')
      assert.deepEqual(hits(withPackages), hits(off), name + '：逐击必须逐位相同')
      assert.deepEqual(stateOf(withPackages, chr), stateOf(off, chr), name + '：资源账必须逐位相同')
      assert.deepEqual(strip(withPackages), strip(off), name + '：除只读读数外整份结果必须逐位相同')
    }
  }
  // 显式 0 与不传同样关闭（开关是唯一入口）
  const explicitOff = run(inputOfRotation('长离@c0', { resourceModelRuntime: 0 }))
  assert.equal(explicitOff.resourceModelRuntime.enabled, false)
  assert.equal(explicitOff.resourceModelRuntime.steps, 0)
})

test('② flag 开启：每个 pilot 与 legacy 逐击一致，且每条写规则都由模型驱动（steps>0、未变异 writes=0）', () => {
  for (const [chr, names] of Object.entries(COVER)) {
    const pilot = pilotOf(chr).migration.pilot
    let steps = 0
    let writes = 0
    for (const name of names) {
      const off = run(inputOfRotation(name))
      const on = run(inputOfRotation(name, { resourceModelRuntime: 1 }))
      const pack = packOf(on, chr)
      assert.equal(pack.ok, true, name + '：' + chr + ' 包必须合规（' + JSON.stringify(pack.errors) + '）')
      assert.deepEqual(pack.errors, [])
      assert.equal(pack.key, pilot.key)
      assert.equal(pack.rid, pilot.rid)
      assert.equal(on.resourceModelRuntime.enabled, true, name + '：开关打开即接管')
      assert.deepEqual(hits(on), hits(off), name + '：逐击必须与 legacy 逐位相同')
      assert.equal(on.total, off.total, name + '：总伤必须与 legacy 逐位相同')
      assert.deepEqual(stateOf(on, chr), stateOf(off, chr), name + '：逐行资源值必须与 legacy 逐位相同')
      assert.equal(pack.writes, 0, name + '：未变异时连 _set 都不进（0 漂移的最强形态）')
      steps += pack.steps
      writes += pack.writes
    }
    assert.ok(steps > 0, chr + '：覆盖 rotation 里必须至少有一条写规则由模型落账')
    assert.equal(writes, 0, chr + '：未变异时整个覆盖集都不许额外写')
  }
  // 模型接管点在 `_steps` 的正式写口上：只读读数里能看见每条规则的下标与前后值
  const on = run(inputOfRotation('长离@c0', { resourceModelRuntime: 1 }))
  assert.deepEqual(on.resourceModelRuntime.ledger.map((entry) => entry.rule), [0, 0, 2, 1, 2])
  assert.equal(on.resourceModelRuntime.steps, 5)
})

test('③ 模型变异必变：count/stack/flag/window/form 各一条，变异 ⇒ 结果变，还原 ⇒ 逐位复绿', () => {
  // count（长离，B2a 自构五行：真 rotation 起手满值，生成量变异会被上限吃掉 ⇒ 用五行覆盖 z21 清空后的加层）
  const lc = inputOfRotation('长离@c0')
  const lcRows = ['z21', 'a11', 'a11', 'a21', 'r1'].map((skill, i) => ({ t: i + 1, chr: '长离', skill, mult: null, times: 1, res: 0 }))
  const countBase = run({ ...lc, rows: lcRows, resourceModelRuntime: 1 })
  const countPkg = clone(pilotOf('长离'))
  countPkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const countMut = run({ ...lc, rows: lcRows, resourceModelRuntime: 1, resourceModel: countPkg })
  assert.ok(countMut.total > countBase.total, 'count：a11/a21 生成 +1→+2 ⇒ 离火更多 ⇒ 热熔增伤更高')
  assert.ok(packOf(countMut, '长离').writes > 0, 'count：变异必须真的改写结果（writes>0）')

  // stack（忌炎，两行自构轴：z01 重击 +1 层 → r1 按 120/层 加倍率；+1→+2 ⇒ r1 的 multAdd 翻倍）
  const jy = inputOfRotation('忌炎@c6')
  const jyRows = [{ t: 1, chr: '忌炎', skill: 'z01', mult: null, times: 1, res: 0 }, { t: 2, chr: '忌炎', skill: 'r1', mult: null, times: 1, res: 0 }]
  const stackBase = run({ ...jy, rows: jyRows, resourceModelRuntime: 1 })
  const stackPkg = clone(pilotOf('忌炎'))
  stackPkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const stackMut = run({ ...jy, rows: jyRows, resourceModelRuntime: 1, resourceModel: stackPkg })
  assert.ok(stackMut.total > stackBase.total, 'stack：锐意层数翻倍 ⇒ r1 的 multAdd 翻倍')
  assert.ok(packOf(stackBase, '忌炎').steps > 0, 'stack：模型必须真的驱动层数写入')

  // flag（菲比 confess@c1：e11 进告解 → r1 mult +90%；把 set true 改成 false ⇒ 告解进不去）
  const fb = inputOfRotation('菲比.confess@c1')
  const flagBase = run({ ...fb, resourceModelRuntime: 1 })
  const flagPkg = clone(pilotOf('菲比'))
  flagPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 3).value.value = false
  const flagMut = run({ ...fb, resourceModelRuntime: 1, resourceModel: flagPkg })
  assert.ok(flagMut.total < flagBase.total, 'flag：告解状态进不去 ⇒ r1 少 90% 倍率')
  assert.ok(flagMut.total > 0, 'flag：不是把整条轴打成 0（差异必须来自那一击）')

  // window（景燃 C3：r1 开 15 秒窗；窗长 15→1 秒 ⇒ 窗内的 fixAtk/elem 少吃到）
  const jr = inputOfRotation('景燃@c3')
  const winBase = run({ ...jr, resourceModelRuntime: 1 })
  const winPkg = clone(pilotOf('景燃'))
  winPkg.bundle.resources[0].opens[0].dur = 1
  winPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 0).value.value = 't + 1'
  const winMut = run({ ...jr, resourceModelRuntime: 1, resourceModel: winPkg })
  assert.ok(winMut.total < winBase.total, 'window：窗长 15s→1s ⇒ 后续命中吃不到 C3 的攻/增伤')
  // 还原（同一份包改回 15s）⇒ 逐位复绿
  const winBack = clone(winPkg)
  winBack.bundle.resources[0].opens[0].dur = 15
  winBack.bundle.stateWrites.find((entry) => entry.legacyRule === 0).value.value = 't + 15'
  assert.deepEqual(hits(run({ ...jr, resourceModelRuntime: 1, resourceModel: winBack })), hits(winBase))

  // form + targetScoped（千咲：结算后写 -1 销账；改成 3 ⇒ 待结算不销账 ⇒ 后续命中重复吃 61803）
  const qx = inputOfRotation('千咲.lockFix@c1')
  const formBase = run({ ...qx, resourceModelRuntime: 1 })
  const formPkg = clone(pilotOf('千咲'))
  formPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 10).value.value = 3
  const formMut = run({ ...qx, resourceModelRuntime: 1, resourceModel: formPkg })
  assert.equal(Math.round(formMut.total - formBase.total), 61803, 'form：多结算一次 61803 固定伤害')
})

test('④ 旧轴无新字段兼容：轴行种子照旧生效（起手值以引擎为准），开关两档逐位相同', () => {
  const base = inputOfRotation('长离@c0')
  const seeded = { ...base, rows: base.rows.map((row, i) => (i === 0 ? { ...row, lihuo: 0 } : row)) }
  const off = run(seeded)
  const on = run({ ...seeded, resourceModelRuntime: 1 })
  assert.equal(packOf(on, '长离').ok, true)
  assert.deepEqual(hits(on), hits(off))
  assert.deepEqual(stateOf(on, '长离'), stateOf(off, '长离'))
  // 第 0 行的 before = 种子 0（不是声明 init 4）⇒ 模型确实从引擎值起算
  assert.equal(stateOf(on, '长离')[0][1].lihuo, 0, '轴行种子必须先生效（模型从引擎值起算）')
  // 同一份 rotation 不带种子时起手值仍是 init 4（种子只在填了的那行生效）
  assert.equal(stateOf(run(inputOfRotation('长离@c0')), '长离')[0][1].lihuo, 4)
})

test('⑤ 非法包 fail-closed：格式/kind/上限/作用域/开窗写法/门/ICD/映射不全 ⇒ 该角色不接管，数字逐位与 legacy 相同', () => {
  const cases = []
  const bad = (chr, label, mutate) => {
    const copy = clone(pilotOf(chr))
    mutate(copy)
    cases.push([`${chr}·${label}`, chr, copy])
  }
  bad('长离', 'format 不符', (pkg) => { pkg.format = 'ww-resource-model-package/0' })
  bad('长离', '试点资源缺失', (pkg) => { pkg.bundle.resources = [] })
  bad('长离', 'max 与数据不一致', (pkg) => { pkg.bundle.resources[0].max.value = 5 })
  bad('长离', '生成量读了轴级输入', (pkg) => { pkg.bundle.sources[0].amount = { mode: 'expr', value: "axisVal('x')" } })
  bad('长离', '映射不全（漏一条写规则）', (pkg) => { pkg.bundle.sources = pkg.bundle.sources.filter((entry) => entry.legacyRule !== 1) })
  bad('长离', '映射错位（指向不写该资源的规则）', (pkg) => { pkg.bundle.sources[0].legacyRule = 3 })
  bad('长离', '消耗方式不在子集', (pkg) => { pkg.bundle.consumers[0].mode = 'ambiguous' })
  bad('长离', '条目指向带目标状态步的规则', (pkg) => { pkg.bundle.consumers[0].legacyRule = 0 })
  bad('长离', '声明了 PassiveDef 读者', (pkg) => { pkg.bundle.resources[0].readers = [{ id: 'x' }] })
  bad('忌炎', 'stack 上限表达式不一致', (pkg) => { pkg.bundle.resources[0].max.value = 'chain >= 6 ? 3 : 0' })
  bad('忌炎', 'gate 与引擎规则不一致', (pkg) => { pkg.bundle.sources[0].gate = ['chain >= 5'] })
  bad('忌炎', 'icd 与引擎规则不一致', (pkg) => { pkg.bundle.sources[0].icd = 1 })
  bad('忌炎', 'when 与引擎规则不一致', (pkg) => { pkg.bundle.sources[0].when = { skill: 'e2' } })
  bad('菲比', 'kind 不是 flag', (pkg) => { pkg.bundle.resources[0].kind = 'count' })
  bad('菲比', 'flag 声明了 max', (pkg) => { pkg.bundle.resources[0].max = { mode: 'const', value: 1 } })
  bad('景燃', 'opens.dur 与开窗写法不一致', (pkg) => { pkg.bundle.resources[0].opens[0].dur = 30 })
  bad('景燃', 'refresh 与写法不一致', (pkg) => { pkg.bundle.resources[0].opens[0].refresh = 'keep' })
  bad('景燃', '开窗写法不在支持集', (pkg) => { pkg.bundle.stateWrites[0].value.value = 't + dur' })
  bad('千咲', 'scope 与数据 targetScoped 不一致', (pkg) => { pkg.bundle.resources[0].scope = 'self' })
  bad('千咲', '未知量的写点', (pkg) => { pkg.bundle.stateWrites[0].value = { mode: 'unknown' } })
  for (const [name, chr, pkg] of cases) {
    const off = run(inputOfRotation(COVER[chr][0]))
    const result = run(inputOfRotation(COVER[chr][0], { resourceModelRuntime: 1, resourceModel: pkg }))
    assert.equal(result.resourceModelRuntime.enabled, true, name + '：用过开关（应当尝试过）')
    assert.equal(result.resourceModelRuntime.ok, false, name + '：必须判不合规')
    assert.ok(result.resourceModelRuntime.errors.length > 0, name + '：必须给出原因')
    assert.equal(packOf(result, chr).ok, false, name + '：该角色的包必须被拒')
    assert.equal(packOf(result, chr).steps, 0, name + '：一次都不许写')
    assert.equal(result.total, off.total, name + '：总伤必须与 legacy 逐位相同')
    assert.deepEqual(hits(result), hits(off), name + '：逐击必须与 legacy 逐位相同')
    assert.deepEqual(stateOf(result, chr), stateOf(off, chr), name + '：资源账必须与 legacy 逐位相同')
  }
})

test('⑥ env 回填 = **实际**量：夹取后的 gained 为 0、clear 不伪造 removed、变异后 gained 跟模型走', () => {
  // gained：长离起手满值 4，a11 声明 +1 但被上限夹住 ⇒ 实际生成量 0（引擎 env.gained 的同一口径）
  const lc = inputOfRotation('长离@c0')
  const clamped = run({ ...lc, rows: [{ t: 1, chr: '长离', skill: 'a11', mult: null, times: 1, res: 0 }], resourceModelRuntime: 1 })
  const gainEntry = clamped.resourceModelRuntime.ledger[0]
  assert.equal(gainEntry.rule, 0)
  assert.equal(gainEntry.before, 4)
  assert.equal(gainEntry.after, 4, '夹在 cap 上')
  assert.equal(gainEntry.gained, 0, 'gained 必须是**实际**写进去的量（被上限夹掉的部分不算）')
  // clear 不是 take ⇒ 不得伪造 removed（引擎 _steps 的 clear 分支不写 env.removed）
  const cleared = run({ ...lc, rows: [{ t: 1, chr: '长离', skill: 'z21', mult: null, times: 1, res: 0 }], resourceModelRuntime: 1 })
  const clearEntry = cleared.resourceModelRuntime.ledger[0]
  assert.equal(clearEntry.rule, 2)
  assert.equal(clearEntry.removed, null, 'clear 不得伪造消耗量')
  assert.equal(clearEntry.after, 0)
  // 变异（忌炎：锐意 +1→+2）⇒ gained 跟着模型走（实际 2，而不是 legacy 的 1），且余量一致
  const jy = inputOfRotation('忌炎@c6')
  const jyRows = [{ t: 1, chr: '忌炎', skill: 'z01', mult: null, times: 1, res: 0 }, { t: 2, chr: '忌炎', skill: 'r1', mult: null, times: 1, res: 0 }]
  const pkg = clone(pilotOf('忌炎'))
  pkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const mut = run({ ...jy, rows: jyRows, resourceModelRuntime: 1, resourceModel: pkg })
  const mutGain = mut.resourceModelRuntime.ledger.filter((entry) => entry.rule === 0)[0]
  assert.equal(mutGain.gained, 2, 'gained 必须是模型实际写进去的量')
  assert.equal(mutGain.after, 2)
  assert.ok(packOf(mut, '忌炎').writes > 0, '变异必须真的改写结果')
  const rowLedger = stateOf(mut, '忌炎').filter((item) => item[0] === 0)[0]
  assert.equal(rowLedger[2].锐意, 2, '行台账余量必须与模型一致')
})

test('⑦ targetScoped 分桶：多怪队列下每个目标各自结算一次；变异后各自重复；桶不串', () => {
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
  assert.equal(packOf(on, '千咲').ok, true, JSON.stringify(packOf(on, '千咲').errors))
  assert.deepEqual(hits(on), hits(off), '两档逐击必须逐位相同')
  // 基数：A 目标首次命中结算一次（1），第二次不再结算（0）；B 目标自己的一次仍在（1）⇒ 桶没有互相清掉
  assert.deepEqual(fixOf(off), [1, 0, 1], 'legacy 分桶基线')
  assert.deepEqual(fixOf(on), [1, 0, 1], '模型接管后分桶必须同形')
  // 变异：结算后不销账（-1 → 3）⇒ 每个目标各自重复结算（A 两次、B 一次）
  const pkg = clone(pilotOf('千咲'))
  pkg.bundle.stateWrites.find((entry) => entry.legacyRule === 10).value.value = 3
  const mut = run({ ...input, resourceModelRuntime: 1, resourceModel: pkg })
  assert.deepEqual(fixOf(mut), [1, 1, 1], '变异后每个目标各自重复（桶按目标各自保留）')
  // 反向自证：把作用域改回 self（桶消失）⇒ 校验直接拒绝，数字回到 legacy
  const badScope = clone(pilotOf('千咲'))
  badScope.bundle.resources[0].scope = 'self'
  const rejected = run({ ...input, resourceModelRuntime: 1, resourceModel: badScope })
  assert.equal(packOf(rejected, '千咲').ok, false)
  assert.deepEqual(hits(rejected), hits(off), '作用域不一致必须 fail-closed（不许按单桶静默改数）')
})