import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { simulateAxis } from '../src/engine/bridge.js'
import { RESOURCE_MODEL_PILOTS, checkPackagesData, resourceModelPilotPackages } from '../build/resourceModelPackages.js'
import { RESOURCE_MODEL_PACKAGE_TEXT } from '../build/resourceModelPackagesData.js'
import { resourceModelRuntimeSource } from '../build/resourceModelRuntimeSource.js'

// ★ B2c（2026-12-12）：统一资源模型·运行时 loader 专项断言。
//
// 全部打在**生产件**上：模型包由生产编译器 `_scripts/resource-model-compile.mjs` 现编再经
// `build/resourceModelPackages.js` 投影（不是夹具副本），计算结果走生产桥
// `src/engine/bridge.js → #legacyFactory（build/nodeFactory.js → factorySource）`，
// loader 本体是注入进引擎 `window.Mech` IIFE 的那段源码（build/resourceModelRuntimeSource.js）。
// 本文件不复刻任何比较器，也不另写「模型 vs 引擎」的第二本账。
//
// 13 个 pilot / 7 个角色（B2b 五条 + B2c 八条；B2c 按派单 ①~⑤ 各至少一条样板）：
//   count → 长离.lihuo｜stack → 忌炎.锐意｜flag → 菲比.gaojie｜window → 景燃.yinYangUntil｜
//   form+targetScoped → 千咲.c1FixAt
//   ① 同规则 take→gain：珂莱塔.灵萃 + 珂莱塔.ksz（`take:{ksz:'all'}` + `gain:{灵萃:'10 * removed'}`）
//   ② 一角色多 pilot：忌炎.破阵值 + 忌炎.破阵（+锐意）／菲比.fy（+告解）／景燃.命火（+阴阳交错）／
//      千咲.jiaoUntil（+C1 待结算）
//   ③ 带 target 步的写点：千咲.jiaoUntil（规则 ①/①b/⑥ 都带 `target.ledgerOnly`，按目标分桶）
//   ④ passives / anomalies 读数：忌炎.破阵（C5 线性读者）／忌炎.破阵值 + 卡提希娅.决意（genUnknown）
//   ⑤ unknown / param 生成量：卡提希娅.决意（ktyJdGain）／忌炎.破阵值（jyPzGain），默认 0 且不伪造 gained
//
// 十组断言（对应派单 ①~⑥ + 0 漂移/变异/fail-closed）：
//   ① flag 关闭（默认）⇒ 0 漂移：给包不给开关 / 内联包在但开关关，数字、逐击、资源账逐位相同；
//   ② flag 开启 ⇒ 与 legacy 逐击相同，且每条写规则都由模型驱动（steps>0）、未变异时连写口都不进（writes=0）；
//   ③ 模型变异 ⇒ 结果必变（五种 kind + take→gain 台账 + 多 pilot 不串 + 命火扣点 + 绞痕窗 + 未知量轴级输入）；
//   ④ 旧轴无新字段兼容：真基准 rotation（含轴行种子）开关两档逐位相同；
//   ⑤ 非法包 fail-closed：格式/kind/上限/作用域/开窗写法/门/ICD/映射/未知输入口/读者/异常 ⇒ 该 pilot 不接管；
//   ⑥ env 回填：模型改写的消耗量与生成量 = 台账实际量（含同规则 take→gain 的 `10 * removed`）；
//   ⑦ targetScoped 分桶：多怪队列下每个目标各自结算一次（C1 待结算 + 绞痕窗各自成桶）；
//   ⑧ 读者/异常读数：passives 的每层系数 × 实时层数、anomalies 的事件数与实际生成量，未知不猜（known=false）；
//   ⑨ unknown/param：默认 0 不伪造 gained，手填轴级输入才生效，未声明的输入口 / 未手填的 param 一律 fail-closed；
//   ⑩ 锚点与默认关闭是**注入源码里的常量**，且包来源是构建期内联（含 13 条 pilot 的 id）。
//
// 为什么不在 `_scripts/test-engine.mjs` 里跑这些功能断言：test-engine 用 `boot()` 读**未改动**的原版 HTML，
// 而 loader 的注入点在 ui-v2 工厂（原版 HTML 与 data/ 逐字节不变是 B2a/B2b/B2c 的边界）。test-engine 只守
// 「接线与默认关闭、锚点唯一、构建期内联包确定性、env 回填源码契约」（C743/C744）。

const packages = resourceModelPilotPackages()
const packagesOf = (chr) => packages.filter((pkg) => pkg.chr === chr)
const pilotOf = (chr, key) => packages.find((pkg) => pkg.chr === chr && pkg.migration.pilot.key === key)
const clone = (value) => JSON.parse(JSON.stringify(value))
const rotation = (name) => JSON.parse(readFileSync(new URL(`../../_scripts/baseline/rotations/${name}.json`, import.meta.url), 'utf8'))
const hitOf = (result) => result.hits.map((hit) => hit.dmg)

// 同一个进程里 AxisIn 会保留上一次 set 过的值 ⇒ 每场都把本批用到的未知量输入显式复位（0 = 声明的 def）。
const AXIS_ZERO = { ktyJdGain: 0, jyPzGain: 0 }

// 真基准 rotation → simulateAxis 输入：面板/链数取自卡本身（与 baseline-run 同一份数据），
// rows 只清「本行倍率/次数/消耗」三个手填字段（基准卡读数的口径，不碰技能与资源）。
function inputOfRotation(name, extra) {
  const rot = rotation(name)
  const chr = rot.chr
  const rows = rot.rows.map((item) => ({ ...item, mult: null, times: 1, res: 0 }))
  const cardPanels = Object.fromEntries((rot.panels || []).map((panel) => [panel.chr, { spec: panel.spec }]))
  return {
    version: 1, team: { main: chr, sub1: '', sub2: '' }, rows, critMode: 'expect', axisInputs: { ...AXIS_ZERO },
    ...(Object.keys(cardPanels).length ? { cardPanels, cardChain: { key: chr, value: Number(rot.chain) || 0 } } : {}),
    ...(extra ?? {}),
  }
}
// 自构轴（只借卡的面板/链数，行自己写）：用于把「生成/消耗/开窗」压到可观测的位置。
function axisOfRotation(name, rows, extra) {
  const base = inputOfRotation(name)
  return { ...base, rows, ...(extra ?? {}) }
}
const rowsOf = (chr, skills, seed) => skills.map((skill, i) => ({
  t: i + 1, chr, skill, mult: null, times: 1, res: 0, ...(i === 0 ? (seed ?? {}) : {}),
}))
const run = (input) => simulateAxis(input)
// 逐行资源快照（前值/后值），口径与 resourceStateLedger 同一份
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

// 每个角色的「覆盖 rotation」：既守 0 漂移，也守 flag 开启逐击一致（每处写点至少被一条覆盖）
const COVER = {
  长离: ['长离@c0', '长离@c1', '长离@c3', '长离@c6'],
  忌炎: ['忌炎@c6', '忌炎@c0', '忌炎@c3'],
  菲比: ['菲比@c1', '菲比.confess@c1', '菲比@c0', '菲比@c3'],
  景燃: ['景燃@c3', '景燃@c6', '景燃@c0', '景燃@c1'],
  千咲: ['千咲.lockFix@c1', '千咲.lockFixOff@c1', '千咲.qxWin@c0'],
  珂莱塔: ['珂莱塔@c0', '珂莱塔@c1', '珂莱塔@c3', '珂莱塔@c6'],
  卡提希娅: ['卡提希娅', '卡提希娅.feng1@c6', '卡提希娅.feng4@c6'],
}

test('前提：13 个 pilot 由生产编译器投影而来（kind 覆盖 + 多 pilot 角色），默认关闭与内联包都是注入源码常量', () => {
  assert.equal(packages.length, 13)
  // kind 覆盖矩阵仍含 B2b 的五种（count/stack/flag/window/form）+ B2c 新增的 count/stack/window
  assert.deepEqual([...new Set(packages.map((pkg) => pkg.migration.pilot.kind))].sort(), ['count', 'flag', 'form', 'stack', 'window'])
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
  // ② 多 pilot：同一角色两条以上，且键不重复（投影是一资源一包）
  for (const chr of ['忌炎', '菲比', '景燃', '千咲', '珂莱塔']) {
    const keys = packagesOf(chr).map((pkg) => pkg.migration.pilot.key)
    assert.ok(keys.length >= 2, chr + '：B2c 必须有一角色多 pilot 的样板')
    assert.equal(new Set(keys).size, keys.length, chr + '：pilot 键不许重复')
  }
  assert.deepEqual(packagesOf('忌炎').map((pkg) => pkg.migration.pilot.key), ['锐意', '破阵值', '破阵'])
  // 确定性：同一份 data/ 两次投影逐字节相同（跨进程对拍在 test-engine 的 C744）
  assert.equal(JSON.stringify(resourceModelPilotPackages()), JSON.stringify(packages))
  // 生成件必须 == 现编投影（过期就红：跑 node ui-v2/build/resourceModelPackages.js --write）
  const drift = checkPackagesData()
  assert.equal(drift.ok, true, '构建期内联包生成件已过期：node ui-v2/build/resourceModelPackages.js --write')
  assert.deepEqual(JSON.parse(RESOURCE_MODEL_PACKAGE_TEXT), packages, '内联文本必须就是这 13 个投影包')
  // 默认关闭是**注入源码里的常量**（构建期缺省 0），不是调用方自觉
  assert.match(resourceModelRuntimeSource, /RESOURCE_MODEL_RUNTIME_DEFAULT = 0;/)
  // 包来源 = 构建期内联：注入源码里带 RESOURCE_MODEL_PACKAGES，且 13 个 pilot 的 id 都在
  assert.match(resourceModelRuntimeSource, /var RESOURCE_MODEL_PACKAGES = JSON\.parse\(/)
  for (const pkg of packages) assert.ok(resourceModelRuntimeSource.includes(pkg.migration.pilot.rid), pkg.chr + '：pilot id 必须内联在源码里')
  // 浏览器不跑编译器：注入源码不得出现 node 依赖 / 编译器入口
  assert.doesNotMatch(resourceModelRuntimeSource, /\brequire\(|from ["']node:|process\.env|resource-model-compile/)
})

test('① flag 关闭（默认）：内联包在但开关关 ⇒ 0 漂移（总伤/逐击/资源账/整份结果逐位相同，loader 一次未写）', () => {
  for (const [chr, names] of Object.entries(COVER)) {
    for (const name of names) {
      const off = run(inputOfRotation(name))
      const withPackages = run(inputOfRotation(name, { resourceModel: packagesOf(chr) }))
      assert.equal(withPackages.resourceModelRuntime.enabled, false, name + '：只给包不给开关 ⇒ 不接管')
      assert.equal(withPackages.resourceModelRuntime.steps, 0, name + '：flag 关闭时模型一次都不写')
      assert.equal(withPackages.total, off.total, name + '：总伤必须逐位相同')
      assert.deepEqual(hitOf(withPackages), hitOf(off), name + '：逐击必须逐位相同')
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
    const list = packagesOf(chr)
    const steps = new Map(list.map((pkg) => [pkg.migration.pilot.key, 0]))
    const writes = new Map(list.map((pkg) => [pkg.migration.pilot.key, 0]))
    for (const name of names) {
      const off = run(inputOfRotation(name))
      const on = run(inputOfRotation(name, { resourceModelRuntime: 1 }))
      assert.equal(on.resourceModelRuntime.enabled, true, name + '：开关打开即接管')
      assert.equal(on.resourceModelRuntime.ok, true, name + '：' + chr + ' 的包必须全合规（' + JSON.stringify(on.resourceModelRuntime.errors) + '）')
      assert.deepEqual(hitOf(on), hitOf(off), name + '：逐击必须与 legacy 逐位相同')
      assert.equal(on.total, off.total, name + '：总伤必须与 legacy 逐位相同')
      assert.deepEqual(stateOf(on, chr), stateOf(off, chr), name + '：逐行资源值必须与 legacy 逐位相同')
      const packs = packsOf(on, chr)
      assert.equal(packs.length, list.length, name + '：该角色的每个 pilot 都要有独立读数（不许互相覆盖）')
      for (const pack of packs) {
        assert.equal(pack.ok, true, name + '：' + pack.key + ' 包必须合规（' + JSON.stringify(pack.errors) + '）')
        assert.deepEqual(pack.errors, [])
        assert.equal(pack.writes, 0, name + '：未变异时连 _set 都不进（' + pack.key + '）')
        steps.set(pack.key, steps.get(pack.key) + pack.steps)
        writes.set(pack.key, writes.get(pack.key) + pack.writes)
      }
    }
    for (const pkg of list) {
      const key = pkg.migration.pilot.key
      assert.ok(steps.get(key) > 0, chr + '.' + key + '：覆盖 rotation 里必须至少有一条写规则由模型落账')
      assert.equal(writes.get(key), 0, chr + '.' + key + '：未变异时整个覆盖集都不许额外写')
    }
  }
  // 模型接管点在 `_steps` 的正式写口上：只读读数里能看见每条规则的下标与前后值
  const on = run(inputOfRotation('长离@c0', { resourceModelRuntime: 1 }))
  assert.deepEqual(ledgerOf(on, 'lihuo').map((entry) => entry.rule), [0, 0, 2, 1, 2])
  assert.equal(on.resourceModelRuntime.steps, 5)
})

test('③ 模型变异必变：count/stack/flag/window/form 各一条，变异 ⇒ 结果变，还原 ⇒ 逐位复绿', () => {
  // count（长离，B2a 自构五行：真 rotation 起手满值，生成量变异会被上限吃掉 ⇒ 用五行覆盖 z21 清空后的加层）
  const lc = inputOfRotation('长离@c0')
  const lcRows = ['z21', 'a11', 'a11', 'a21', 'r1'].map((skill, i) => ({ t: i + 1, chr: '长离', skill, mult: null, times: 1, res: 0 }))
  const countBase = run({ ...lc, rows: lcRows, resourceModelRuntime: 1 })
  const countPkg = clone(pilotOf('长离', 'lihuo'))
  countPkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const countMut = run({ ...lc, rows: lcRows, resourceModelRuntime: 1, resourceModel: countPkg })
  assert.ok(countMut.total > countBase.total, 'count：a11/a21 生成 +1→+2 ⇒ 离火更多 ⇒ 热熔增伤更高')
  assert.ok(packOf(countMut, '长离', 'lihuo').writes > 0, 'count：变异必须真的改写结果（writes>0）')

  // stack（忌炎，两行自构轴：z01 重击 +1 层 → r1 按 120/层 加倍率；+1→+2 ⇒ r1 的 multAdd 翻倍）
  const jy = inputOfRotation('忌炎@c6')
  const jyRows = [{ t: 1, chr: '忌炎', skill: 'z01', mult: null, times: 1, res: 0 }, { t: 2, chr: '忌炎', skill: 'r1', mult: null, times: 1, res: 0 }]
  const stackBase = run({ ...jy, rows: jyRows, resourceModelRuntime: 1 })
  const stackPkg = clone(pilotOf('忌炎', '锐意'))
  stackPkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const stackMut = run({ ...jy, rows: jyRows, resourceModelRuntime: 1, resourceModel: stackPkg })
  assert.ok(stackMut.total > stackBase.total, 'stack：锐意层数翻倍 ⇒ r1 的 multAdd 翻倍')
  assert.ok(packOf(stackBase, '忌炎', '锐意').steps > 0, 'stack：模型必须真的驱动层数写入')

  // flag（菲比 confess@c1：e11 进告解 → r1 mult +90%；把 set true 改成 false ⇒ 告解进不去）
  const fb = inputOfRotation('菲比.confess@c1')
  const flagBase = run({ ...fb, resourceModelRuntime: 1 })
  const flagPkg = clone(pilotOf('菲比', 'gaojie'))
  flagPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 3).value.value = false
  const flagMut = run({ ...fb, resourceModelRuntime: 1, resourceModel: flagPkg })
  assert.ok(flagMut.total < flagBase.total, 'flag：告解状态进不去 ⇒ r1 少 90% 倍率')
  assert.ok(flagMut.total > 0, 'flag：不是把整条轴打成 0（差异必须来自那一击）')

  // window（景燃 C3：r1 开 15 秒窗；窗长 15→1 秒 ⇒ 窗内的 fixAtk/elem 少吃到）
  const jr = inputOfRotation('景燃@c3')
  const winBase = run({ ...jr, resourceModelRuntime: 1 })
  const winPkg = clone(pilotOf('景燃', 'yinYangUntil'))
  winPkg.bundle.resources[0].opens[0].dur = 1
  winPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 0).value.value = 't + 1'
  const winMut = run({ ...jr, resourceModelRuntime: 1, resourceModel: winPkg })
  assert.ok(winMut.total < winBase.total, 'window：窗长 15s→1s ⇒ 后续命中吃不到 C3 的攻/增伤')
  // 还原（同一份包改回 15s）⇒ 逐位复绿
  const winBack = clone(winPkg)
  winBack.bundle.resources[0].opens[0].dur = 15
  winBack.bundle.stateWrites.find((entry) => entry.legacyRule === 0).value.value = 't + 15'
  assert.deepEqual(hitOf(run({ ...jr, resourceModelRuntime: 1, resourceModel: winBack })), hitOf(winBase))

  // form + targetScoped（千咲：结算后写 -1 销账；改成 3 ⇒ 待结算不销账 ⇒ 后续命中重复吃 61803）
  const qx = inputOfRotation('千咲.lockFix@c1')
  const formBase = run({ ...qx, resourceModelRuntime: 1 })
  const formPkg = clone(pilotOf('千咲', 'c1FixAt'))
  formPkg.bundle.stateWrites.find((entry) => entry.legacyRule === 10).value.value = 3
  const formMut = run({ ...qx, resourceModelRuntime: 1, resourceModel: formPkg })
  assert.equal(Math.round(formMut.total - formBase.total), 61803, 'form：多结算一次 61803 固定伤害')
})

test('③b 同规则 take→gain 有序（珂莱塔）：先扣后生 ⇒ 生成量 = 模型扣点量 × 10，台账与资源账同时对齐', () => {
  // 自构两行：lc=0 起手（显式 0）⇒ e11 先 take 全部可塑晶质、再按 10×removed 回灵萃
  const base = axisOfRotation('珂莱塔@c0', [
    { t: 1, chr: '珂莱塔', skill: 'e11', mult: null, times: 1, res: 0, lc: 0 },
    { t: 2, chr: '珂莱塔', skill: 'e21', mult: null, times: 1, res: 0 },
  ])
  const on = run({ ...base, resourceModelRuntime: 1 })
  const takeRule = ledgerOf(on, 'ksz').find((entry) => entry.rule === 2)
  const gainRule = ledgerOf(on, '灵萃').find((entry) => entry.rule === 2)
  assert.equal(takeRule.removed, 6, 'legacy 口径：e11 消耗全部 6 颗可塑晶质')
  assert.equal(gainRule.gained, 60, 'legacy 口径：6 颗 × 10 = 60 点灵萃')
  assert.equal(gainRule.after, 60, '灵萃从 0 生成到 60（上限 120 未夹）')
  // 变异扣点：take 改 upTo 2 ⇒ 生成量必须是 20（= 10 × 模型扣点量），不是 legacy 的 60
  const kszPkg = clone(pilotOf('珂莱塔', 'ksz'))
  const use = kszPkg.bundle.consumers.find((entry) => entry.legacyRule === 2)
  use.mode = 'upTo'
  use.amount = { mode: 'const', value: 2 }
  const takeMut = run({ ...base, resourceModelRuntime: 1, resourceModel: [clone(pilotOf('珂莱塔', '灵萃')), kszPkg] })
  const mutTake = ledgerOf(takeMut, 'ksz').find((entry) => entry.rule === 2)
  const mutGain = ledgerOf(takeMut, '灵萃').find((entry) => entry.rule === 2)
  assert.equal(mutTake.removed, 2, '模型扣点量 = 2（引擎 take 已被模型扣点覆盖）')
  assert.equal(mutTake.after, 4, '可塑晶质余量 = 4（扣点写回真实状态）')
  assert.equal(mutGain.gained, 20, '同规则下游 gain 必须跟着模型扣点量走：10 × 2 = 20')
  assert.equal(mutGain.after, 20)
  assert.equal(mutGain.gained, 10 * mutTake.removed, '判据：生成量 == 10 × 同规则模型扣点量（先扣后生）')
  // 台账（resourceStateLedger）与模型读数同源：灵萃 60 → 20
  const rowOf = (result) => stateOf(result, '珂莱塔').find((item) => item[0] === 0)[2]
  assert.equal(rowOf(on).灵萃, 60)
  assert.equal(rowOf(takeMut).灵萃, 20)
  assert.notDeepEqual(stateOf(takeMut, '珂莱塔'), stateOf(on, '珂莱塔'), '变异后资源账必须变（不是只改只读读数）')
  // 生成量变异 ⇒ 伤害必变（e21 的【揭幕者】resGate 读灵萃 ≥120）：60→120 ⇒ 那一击 +80% 倍率
  const srcPkg = clone(pilotOf('珂莱塔', '灵萃'))
  srcPkg.bundle.sources.find((entry) => entry.legacyRule === 2).amount.value = '120'
  const srcMut = run({ ...base, resourceModelRuntime: 1, resourceModel: [srcPkg, clone(pilotOf('珂莱塔', 'ksz'))] })
  assert.ok(srcMut.total > on.total, '灵萃 60→120 ⇒ 揭幕者成立 ⇒ e21 倍率 +80%')
  assert.equal(Math.round(srcMut.hits[1].dmg), 57510, '与探针独立复算的逐击读数一致（改一处只动这一击）')
  // 还原 ⇒ 逐位复绿
  assert.deepEqual(hitOf(run({ ...base, resourceModelRuntime: 1, resourceModel: [clone(pilotOf('珂莱塔', '灵萃')), clone(pilotOf('珂莱塔', 'ksz'))] })), hitOf(on))
})

test('③c 一角色多 pilot 不互相覆盖：菲比【福音】+【告解】同场各自落账，改一个不动另一个', () => {
  const fb = inputOfRotation('菲比@c1')
  const on = run({ ...fb, resourceModelRuntime: 1 })
  const packs = packsOf(on, '菲比')
  assert.deepEqual(packs.map((pack) => pack.key).sort(), ['fy', 'gaojie'])
  // 两本账各自独立：福音的扣点/生成只落在 fy，告解只落在 gaojie
  const fyLedger = ledgerOf(on, 'fy')
  const flagLedger = ledgerOf(on, 'gaojie')
  assert.ok(fyLedger.length > 0, '福音必须有落账')
  assert.ok(flagLedger.length > 0, '告解必须有落账')
  assert.ok(fyLedger.every((entry) => entry.key === 'fy') && flagLedger.every((entry) => entry.key === 'gaojie'))
  // 变异福音的生成量 ⇒ fy 的资源账变、告解的资源值与逐击伤害一位不差
  const fyPkg = clone(pilotOf('菲比', 'fy'))
  fyPkg.bundle.sources.find((entry) => entry.legacyRule === 4).amount.value = 30
  const mut = run({ ...fb, resourceModelRuntime: 1, resourceModel: [fyPkg, clone(pilotOf('菲比', 'gaojie'))] })
  const fyOf = (result) => stateOf(result, '菲比').map((item) => item[2].fy)
  assert.notDeepEqual(fyOf(mut), fyOf(on), '福音生成 60→30 ⇒ 资源账必须变')
  assert.deepEqual(hitOf(mut), hitOf(on), '福音不进任何乘区 ⇒ 伤害一位不动（另一本账没被牵连）')
  assert.equal(packOf(mut, '菲比', 'gaojie').writes, 0, '告解的包一次都不该被福音的变异带着写')
  assert.equal(stateOf(mut, '菲比').map((item) => item[2].gaojie).join(','),
    stateOf(on, '菲比').map((item) => item[2].gaojie).join(','), '告解状态逐行不变')
})

test('③d 景燃【命火】：同规则外的「扣点 → 生成 → 清空」三处写点各自落账，扣点变异 ⇒ 倍率门翻转', () => {
  const jr = axisOfRotation('景燃@c3', [
    { t: 1, chr: '景燃', skill: 'r1', mult: null, times: 1, res: 0 },
    { t: 2, chr: '景燃', skill: 'z01', mult: null, times: 1, res: 0 },
    { t: 3, chr: '景燃', skill: 'z11', mult: null, times: 1, res: 0 },
    { t: 4, chr: '景燃', skill: 'z01', mult: null, times: 1, res: 0 },
  ])
  const on = run({ ...jr, resourceModelRuntime: 1 })
  const ledger = ledgerOf(on, '命火')
  assert.deepEqual(ledger.map((entry) => entry.rule), [8, 7, 7, 7], '规则 8 生成 100、规则 7 每次重击扣 25')
  assert.equal(ledger[0].gained, 0, '起手满值 100 ⇒ 生成被上限夹成 0（actual 量）')
  assert.deepEqual(ledger.slice(1).map((entry) => entry.removed), [25, 25, 25])
  assert.deepEqual(ledger.slice(1).map((entry) => entry.after), [75, 50, 25])
  // 扣点变异 25→60：第三发重击前命火已归零 ⇒ 「命火>0」的倍率门翻转 ⇒ 伤害必降
  const mhPkg = clone(pilotOf('景燃', '命火'))
  mhPkg.bundle.consumers.find((entry) => entry.legacyRule === 7).amount.value = 60
  const mut = run({ ...jr, resourceModelRuntime: 1, resourceModel: [mhPkg, clone(pilotOf('景燃', 'yinYangUntil'))] })
  assert.ok(mut.total < on.total, '命火扣得更快 ⇒ 第三发重击丢掉 C2 的命火倍率 ⇒ 总伤必降')
  // 第一次扣满 60（100→40），第二次只能扣到 0（40→0）⇒ 「实际消耗量」按台账记账
  assert.deepEqual(ledgerOf(mut, '命火').filter((entry) => entry.rule === 7).map((entry) => entry.removed), [60, 40])
  assert.deepEqual(ledgerOf(mut, '命火').filter((entry) => entry.rule === 7).map((entry) => entry.after), [40, 0])
  // 还原 ⇒ 逐位复绿
  assert.deepEqual(hitOf(run({ ...jr, resourceModelRuntime: 1, resourceModel: [clone(pilotOf('景燃', '命火')), clone(pilotOf('景燃', 'yinYangUntil'))] })), hitOf(on))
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
  const entry = ledgerOf(on, 'jiaoUntil').find((item) => item.rule === 0)
  assert.equal(entry.before, -99, '起手哨兵 -99')
  assert.equal(entry.after, 31, '规则 ①：set jiaoUntil = t + 30（t=1）')
  // 映射完备性：每条写 jiaoUntil 的规则都必须有 open 条目（规则 ①/①b/⑥ 三处；⑥ 要击败+解弦视界，
  // 现有 rotation 不覆盖它的行为，只能由包校验 + 这条结构断言守住「模型认领了三处写点」）
  const jiaoRules = pilotOf('千咲', 'jiaoUntil').bundle.stateWrites.map((write) => write.legacyRule)
  assert.deepEqual(jiaoRules, [0, 1, 6], '虚无绞痕的三处写点必须一条不漏（含 target 早退分支里的 ①/①b/⑥）')
  assert.ok(pilotOf('千咲', 'jiaoUntil').bundle.stateWrites.every((write) => write.role === 'open'))
  // 窗长 30→5：t=12 那一击掉出终焉窗（C6 的异常效应加深 30% / 千咲伤害 +40%）⇒ 伤害必降
  const pkg = clone(pilotOf('千咲', 'jiaoUntil'))
  pkg.bundle.resources[0].opens.forEach((open) => { open.dur = 5 })
  pkg.bundle.stateWrites.forEach((write) => { if (write.role === 'open') write.value.value = 't + 5' })
  const mut = run({ ...qx, resourceModelRuntime: 1, resourceModel: [pkg, clone(pilotOf('千咲', 'c1FixAt'))] })
  assert.ok(mut.total < on.total, '绞痕窗缩短 ⇒ t=12 那一击吃不到终焉的加深/易伤 ⇒ 总伤必降')
  assert.equal(Math.round(hitOf(on)[2]), 3824, '窗内（t=12）legacy 逐击读数')
  assert.equal(Math.round(hitOf(mut)[2]), 2701, '窗过期（t=12）变异后逐击读数')
  // 还原 ⇒ 逐位复绿
  assert.deepEqual(hitOf(run({ ...qx, resourceModelRuntime: 1, resourceModel: [clone(pilotOf('千咲', 'jiaoUntil')), clone(pilotOf('千咲', 'c1FixAt'))] })), hitOf(on))
})

test('④ 旧轴无新字段兼容：轴行种子照旧生效（起手值以引擎为准），开关两档逐位相同', () => {
  const base = inputOfRotation('长离@c0')
  const seeded = { ...base, rows: base.rows.map((row, i) => (i === 0 ? { ...row, lihuo: 0 } : row)) }
  const off = run(seeded)
  const on = run({ ...seeded, resourceModelRuntime: 1 })
  assert.equal(packOf(on, '长离', 'lihuo').ok, true)
  assert.deepEqual(hitOf(on), hitOf(off))
  assert.deepEqual(stateOf(on, '长离'), stateOf(off, '长离'))
  // 第 0 行的 before = 种子 0（不是声明 init 4）⇒ 模型确实从引擎值起算
  assert.equal(stateOf(on, '长离')[0][1].lihuo, 0, '轴行种子必须先生效（模型从引擎值起算）')
  // 同一份 rotation 不带种子时起手值仍是 init 4（种子只在填了的那行生效）
  assert.equal(stateOf(run(inputOfRotation('长离@c0')), '长离')[0][1].lihuo, 4)
})

test('⑤ 非法包 fail-closed：格式/kind/上限/作用域/开窗/门/ICD/映射/未知输入口/读者/异常 ⇒ 该 pilot 不接管', () => {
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
  bad('长离', 'lihuo', '消耗量是未知量', (pkg) => { pkg.bundle.consumers[0].amount = { mode: 'unknown', unknownInput: 'jyPzGain' } })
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
  // ★ B2c 新增：未知输入口 / 读者 / 异常 / pilot 元数据
  bad('忌炎', '破阵值', '未知量与引擎输入口不一致', (pkg) => {
    pkg.bundle.sources.find((entry) => entry.amount.mode === 'unknown').amount.unknownInput = 'ktyJdGain'
  })
  bad('忌炎', '破阵值', '未知量没有声明轴级输入', (pkg) => {
    const src = pkg.bundle.sources.find((entry) => entry.amount.mode === 'unknown')
    src.amount.unknownInput = 'jyPzMissing'
  })
  bad('忌炎', '破阵值', '异常声明的来源不是未知量', (pkg) => { pkg.bundle.anomalies[0].source = '忌炎.破阵值#src2' })
  bad('忌炎', '破阵', '读者 per 与生产 stack.buff 不一致', (pkg) => { pkg.bundle.passives[0].per = 0.05 })
  bad('忌炎', '破阵', '读者的 buffRef 在生产数据里不存在', (pkg) => { pkg.bundle.passives[0].buffRef = 'ch__5_atk_99' })
  bad('忌炎', '破阵', '条件读者（B3 才接）', (pkg) => { pkg.bundle.passives[0].min = 3 })
  bad('忌炎', '破阵', 'resources.readers 指向不存在的 PassiveDef', (pkg) => { pkg.bundle.resources[0].readers = ['忌炎.破阵#pas9'] })
  bad('忌炎', '破阵', 'pilot.kind 与资源本体不一致', (pkg) => { pkg.migration.pilot.kind = 'count' })
  bad('珂莱塔', 'ksz', '扣点模式与引擎规则不符（clear 指向 take 规则）', (pkg) => {
    const use = pkg.bundle.consumers.find((entry) => entry.legacyRule === 2)
    use.mode = 'clear'
  })
  // ③ 带 target 步的写点：映射完备性照样要守（漏掉规则 ⑥ 的那条 open 条目 ⇒ 拒绝）
  bad('千咲', 'jiaoUntil', 'target 步写点的映射不全（漏规则 6）', (pkg) => {
    pkg.bundle.stateWrites = pkg.bundle.stateWrites.filter((entry) => entry.legacyRule !== 6)
  })
  for (const [name, chr, key, pkg] of cases) {
    const rotationName = COVER[chr][0]
    const off = run(inputOfRotation(rotationName))
    const result = run(inputOfRotation(rotationName, { resourceModelRuntime: 1, resourceModel: [pkg] }))
    assert.equal(result.resourceModelRuntime.enabled, true, name + '：用过开关（应当尝试过）')
    assert.equal(result.resourceModelRuntime.ok, false, name + '：必须判不合规')
    assert.ok(result.resourceModelRuntime.errors.length > 0, name + '：必须给出原因')
    assert.equal(packOf(result, chr, key).ok, false, name + '：该 pilot 的包必须被拒')
    assert.equal(packOf(result, chr, key).steps, 0, name + '：一次都不许写')
    assert.equal(result.total, off.total, name + '：总伤必须与 legacy 逐位相同')
    assert.deepEqual(hitOf(result), hitOf(off), name + '：逐击必须与 legacy 逐位相同')
    assert.deepEqual(stateOf(result, chr), stateOf(off, chr), name + '：资源账必须与 legacy 逐位相同')
  }
  // 同一角色两条同键包 ⇒ 第二条 fail-closed（不许两条包抢同一把资源）
  const dup = run(inputOfRotation('菲比@c1', { resourceModelRuntime: 1, resourceModel: [clone(pilotOf('菲比', 'fy')), clone(pilotOf('菲比', 'fy'))] }))
  assert.ok(dup.resourceModelRuntime.errors.some((message) => /同键 pilot/.test(message)), '重复 pilot 键必须报错：' + JSON.stringify(dup.resourceModelRuntime.errors))
  assert.equal(dup.resourceModelRuntime.ok, false)
})

test('⑥ env 回填 = **实际**量：夹取后的 gained 为 0、clear 不伪造 removed、变异后 gained 跟模型走', () => {
  // gained：长离起手满值 4，a11 声明 +1 但被上限夹住 ⇒ 实际生成量 0（引擎 env.gained 的同一口径）
  const lc = inputOfRotation('长离@c0')
  const clamped = run({ ...lc, rows: [{ t: 1, chr: '长离', skill: 'a11', mult: null, times: 1, res: 0 }], resourceModelRuntime: 1 })
  const gainEntry = ledgerOf(clamped, 'lihuo')[0]
  assert.equal(gainEntry.rule, 0)
  assert.equal(gainEntry.before, 4)
  assert.equal(gainEntry.after, 4, '夹在 cap 上')
  assert.equal(gainEntry.gained, 0, 'gained 必须是**实际**写进去的量（被上限夹掉的部分不算）')
  // clear 不是 take ⇒ 不得伪造 removed（引擎 _steps 的 clear 分支不写 env.removed）
  const cleared = run({ ...lc, rows: [{ t: 1, chr: '长离', skill: 'z21', mult: null, times: 1, res: 0 }], resourceModelRuntime: 1 })
  const clearEntry = ledgerOf(cleared, 'lihuo')[0]
  assert.equal(clearEntry.rule, 2)
  assert.equal(clearEntry.removed, null, 'clear 不得伪造消耗量')
  assert.equal(clearEntry.after, 0)
  // 变异（忌炎：锐意 +1→+2）⇒ gained 跟着模型走（实际 2，而不是 legacy 的 1），且余量一致
  const jy = inputOfRotation('忌炎@c6')
  const jyRows = [{ t: 1, chr: '忌炎', skill: 'z01', mult: null, times: 1, res: 0 }, { t: 2, chr: '忌炎', skill: 'r1', mult: null, times: 1, res: 0 }]
  const pkg = clone(pilotOf('忌炎', '锐意'))
  pkg.bundle.sources.find((entry) => entry.legacyRule === 0).amount.value = 2
  const mut = run({ ...jy, rows: jyRows, resourceModelRuntime: 1, resourceModel: pkg })
  const mutGain = ledgerOf(mut, '锐意').filter((entry) => entry.rule === 0)[0]
  assert.equal(mutGain.gained, 2, 'gained 必须是模型实际写进去的量')
  assert.equal(mutGain.after, 2)
  assert.ok(packOf(mut, '忌炎', '锐意').writes > 0, '变异必须真的改写结果')
  const rowLedger = stateOf(mut, '忌炎').filter((item) => item[0] === 0)[0]
  assert.equal(rowLedger[2].锐意, 2, '行台账余量必须与模型一致')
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
  // 基数：A 目标首次命中结算一次（1），第二次不再结算（0）；B 目标自己的一次仍在（1）⇒ 桶没有互相清掉
  assert.deepEqual(fixOf(off), [1, 0, 1], 'legacy 分桶基线')
  assert.deepEqual(fixOf(on), [1, 0, 1], '模型接管后分桶必须同形')
  // 绞痕窗：两个 lockOn 各自成桶（t+30 = 32 / 34），互不覆盖
  const jiao = ledgerOf(on, 'jiaoUntil').filter((entry) => entry.rule === 1).map((entry) => entry.after)
  assert.deepEqual(jiao, [32, 34], '按目标分桶：A 目标 2+30、B 目标 4+30，后写不覆盖前写')
  // 变异：结算后不销账（-1 → 3）⇒ 每个目标各自重复结算（A 两次、B 一次）
  const pkg = clone(pilotOf('千咲', 'c1FixAt'))
  pkg.bundle.stateWrites.find((entry) => entry.legacyRule === 10).value.value = 3
  const mut = run({ ...input, resourceModelRuntime: 1, resourceModel: pkg })
  assert.deepEqual(fixOf(mut), [1, 1, 1], '变异后每个目标各自重复（桶按目标各自保留）')
  // 反向自证：把作用域改回 self（桶消失）⇒ 校验直接拒绝，数字回到 legacy
  const badScope = clone(pilotOf('千咲', 'c1FixAt'))
  badScope.bundle.resources[0].scope = 'self'
  const rejected = run({ ...input, resourceModelRuntime: 1, resourceModel: badScope })
  assert.equal(packOf(rejected, '千咲', 'c1FixAt').ok, false)
  assert.deepEqual(hitOf(rejected), hitOf(off), '作用域不一致必须 fail-closed（不许按单桶静默改数）')
})

test('⑧ 读者/异常读数接入 result：passives 每层系数 × 实时层数、anomalies 事件数与实际生成量，未知不猜', () => {
  // 忌炎 c6：C5【破阵】= stack.buff 线性读者（每层 0.03 进 atk）
  const jy = inputOfRotation('忌炎@c6', { resourceModelRuntime: 1 })
  const on = run(jy)
  const brk = packOf(on, '忌炎', '破阵')
  assert.equal(brk.ok, true, JSON.stringify(brk.errors))
  assert.equal(brk.passives.length, 1, '忌炎.破阵 必须带出 1 条读者读数')
  const passive = brk.passives[0]
  assert.equal(passive.id, '忌炎.破阵#pas1')
  assert.equal(passive.zone, 'atk')
  assert.equal(passive.per, 0.03)
  assert.equal(passive.buffRef, 'ch__5_atk_44')
  assert.equal(passive.layers, 15, '满层 15（变1 叠满）')
  assert.equal(passive.value, 0.03 * 15, '读数 = 每层系数 × 实时层数')
  assert.equal(passive.active, true)
  assert.equal(passive.known, true, '层数来自实时状态 ⇒ known')
  // 本批读者**不改伤害**：开关两档逐击相同（passive 只是读数）
  assert.deepEqual(hitOf(on), hitOf(run(inputOfRotation('忌炎@c6'))))
  // 未知生成量（破阵值）：默认轴级输入 0 ⇒ 事件数照记、实际生成量 0、known=false（不猜）
  const pzOff = packOf(on, '忌炎', '破阵值')
  const anomalyOff = pzOff.anomalies[0]
  assert.equal(anomalyOff.id, '忌炎.破阵值#anm1')
  assert.equal(anomalyOff.kind, 'genUnknown')
  assert.equal(anomalyOff.mode, 'unknown')
  assert.equal(anomalyOff.input.key, 'jyPzGain')
  assert.equal(anomalyOff.input.provided, false, '未手填 ⇒ provided=false')
  assert.equal(anomalyOff.known, false, '未手填的未知量不看数（known=false）')
  assert.ok(anomalyOff.events > 0, '真实命中必须记进异常视图（事件数来自模型落账，不是抄声明）')
  // 手填 10 ⇒ 实际生成量 = 10 × 事件数、known=true
  const jyTen = run(inputOfRotation('忌炎@c6', { resourceModelRuntime: 1, axisInputs: { ...AXIS_ZERO, jyPzGain: 10 } }))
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
  assert.equal(ktyPack.ok, true, JSON.stringify(ktyPack.errors))
  assert.equal(ktyPack.anomalies[0].input.key, 'ktyJdGain')
  assert.equal(ktyPack.anomalies[0].known, false)
  assert.equal(ledgerOf(kty, '决意').filter((entry) => entry.rule === 9).every((entry) => entry.gained === 0), true,
    '默认 0 ⇒ 生成量 0（不得伪造 gained）')
  // 复位：同一进程里 AxisIn 会保留上一次 set 的值
  const restored = run(inputOfRotation('忌炎@c6', { resourceModelRuntime: 1, axisInputs: { ...AXIS_ZERO } }))
  assert.equal(packOf(restored, '忌炎', '破阵值').anomalies[0].input.value, 0)
})

test('⑨ unknown/param 生成量从轴级输入读取：默认 0 且不伪造，手填才生效，坏输入口 fail-closed', () => {
  // 自构三行：pz=0 起手 ⇒ 两个 a1 各积攒一次，第三行 e1 的「≥30」门决定 +20% 增伤
  const rows = [
    { t: 1, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0, pz: 0 },
    { t: 2, chr: '忌炎', skill: 'a1', mult: null, times: 1, res: 0 },
    { t: 3, chr: '忌炎', skill: 'e1', mult: null, times: 1, res: 0 },
  ]
  const base = axisOfRotation('忌炎@c0', rows)
  const zero = run({ ...base, resourceModelRuntime: 1 })
  const zeroLedger = ledgerOf(zero, '破阵值').filter((entry) => entry.rule === 7)
  assert.deepEqual(zeroLedger.map((entry) => entry.gained), [0, 0], '默认 0 ⇒ 每次生成 0（未知不猜）')
  assert.deepEqual(zeroLedger.map((entry) => entry.after), [0, 0])
  // 手填 15 ⇒ 两次命中积攒 30 ⇒ e1 的「破阵值 ≥30」门打开（+20% 增伤）
  const fifteen = run({ ...base, resourceModelRuntime: 1, axisInputs: { ...AXIS_ZERO, jyPzGain: 15 } })
  assert.deepEqual(ledgerOf(fifteen, '破阵值').filter((entry) => entry.rule === 7).map((entry) => entry.after), [15, 30])
  assert.ok(fifteen.total > zero.total, '轴级输入把门槛推过 ⇒ e1 吃到 +20% ⇒ 伤害必增')
  assert.equal(packOf(fifteen, '忌炎', '破阵值').anomalies[0].known, true)
  // 手填值超上限由资源 max 夹取（60），实际量照实记账
  const huge = run({ ...base, resourceModelRuntime: 1, axisInputs: { ...AXIS_ZERO, jyPzGain: 60 } })
  assert.deepEqual(ledgerOf(huge, '破阵值').filter((entry) => entry.rule === 7).map((entry) => entry.after), [60, 60])
  // param：把来源改成 param（paramKeys 指向同一个轴级输入口）+ 异常改 paramMissing ⇒ 允许接管，读数照轴级输入
  const paramPkg = clone(pilotOf('忌炎', '破阵值'))
  const paramSrc = paramPkg.bundle.sources.find((entry) => entry.amount.mode === 'unknown')
  paramSrc.amount = { mode: 'param', paramKeys: ['jyPzGain'] }
  paramPkg.bundle.anomalies[0].kind = 'paramMissing'
  const paramZero = run({ ...base, resourceModelRuntime: 1, resourceModel: [paramPkg] })
  assert.equal(packOf(paramZero, '忌炎', '破阵值').ok, true, JSON.stringify(packOf(paramZero, '忌炎', '破阵值').errors))
  assert.equal(packOf(paramZero, '忌炎', '破阵值').anomalies[0].mode, 'param')
  assert.deepEqual(ledgerOf(paramZero, '破阵值').filter((entry) => entry.rule === 7).map((entry) => entry.gained), [0, 0],
    'param 默认不手填 ⇒ 0（不伪造）')
  const paramTen = run({ ...base, resourceModelRuntime: 1, axisInputs: { ...AXIS_ZERO, jyPzGain: 10 }, resourceModel: [paramPkg] })
  assert.deepEqual(ledgerOf(paramTen, '破阵值').filter((entry) => entry.rule === 7).map((entry) => entry.after), [10, 20])
  // param 的键没有声明 ⇒ fail-closed（不许凭空造外参）
  const badParam = clone(paramPkg)
  badParam.bundle.sources.find((entry) => entry.amount.mode === 'param').amount = { mode: 'param', paramKeys: ['lifeMaxPct'] }
  const rejected = run({ ...base, resourceModelRuntime: 1, resourceModel: [badParam] })
  assert.equal(packOf(rejected, '忌炎', '破阵值').ok, false)
  assert.ok(packOf(rejected, '忌炎', '破阵值').errors.some((message) => /lifeMaxPct/.test(message)), JSON.stringify(packOf(rejected, '忌炎', '破阵值').errors))
  assert.equal(rejected.total, run(base).total, 'fail-closed ⇒ 数字回到 legacy')
  // 复位（AxisIn 在进程内保留）
  assert.equal(packOf(run({ ...base, resourceModelRuntime: 1, axisInputs: { ...AXIS_ZERO } }), '忌炎', '破阵值').anomalies[0].input.value, 0)
})
