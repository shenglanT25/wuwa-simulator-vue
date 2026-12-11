import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { simulateAxis } from '../src/engine/bridge.js'
import { resourceModelRuntimeSource } from '../build/resourceModelRuntimeSource.js'

// ★ B2a（2026-12-12）：统一资源模型·运行时 loader 的专项断言（试点 = 长离·离火）。
//
// 全部打在**生产件**上：模型包由生产编译器 `_scripts/resource-model-compile.mjs` 现编（不是夹具副本），
// 计算结果走生产桥 `src/engine/bridge.js → #legacyFactory（build/nodeFactory.js → factorySource）`，
// loader 本体是注入进工厂的那段源码（build/resourceModelRuntimeSource.js）。本文件不复刻任何比较器。
//
// 五条（对应派单 ①~⑤）：
//   ① flag 关闭（默认）⇒ 0 漂移：给包但不给开关，数字/逐击/资源账与不给包逐位相同；
//   ② flag 开启 ⇒ 试点资源行为与 legacy 逐击相同（含逐行资源值），且模型确实驱动了每一条写规则；
//   ③ 故意改模型包的 generation / consumption 数值 ⇒ 结果必须变（且差异从模型数值生效的那一击开始）；
//   ④ 旧轴无新字段兼容：不带模型字段的旧轴（含轴行种子 `lihuo`、真基准 rotation）开关两档逐位相同；
//   ⑤ 非法模型包 fail-closed：格式/子集/与生产数据不一致/映射不全 ⇒ 不接管，数字与 legacy 逐位相同。
//
// 为什么不在 `_scripts/test-engine.mjs` 里跑这五条：test-engine 用 `boot()` 读**未改动**的原版 HTML，
// 而 B2a 的注入点在 ui-v2 工厂（原版 HTML 与 data/ 逐字节不变是 B2a 的边界）。所以功能断言归这里，
// test-engine 只守「接线与默认关闭」（C-号在 test-engine 里，静态 + 锚点契约）。

const WS = fileURLToPath(new URL('../../', import.meta.url))
const { compileModel } = await import(new URL('../../_scripts/resource-model-compile.mjs', import.meta.url).href)
const compiled = compileModel({ ws: WS })
const pilotPkg = compiled.packages.find((item) => item.scope === 'character' && item.chr === '长离')

const TEAM = { main: '长离', sub1: '', sub2: '' }
const row = (t, skill, extra) => ({ t, chr: '长离', skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })
// z21 清空 → a11/a11 各 +1 → a21 +1 → r1 +4（上限 4）：五条写规则全覆盖，且第 2/3 击隔着一次生成，
// 让「生成量」与「消耗量」的变异都能落在可观测的击上。
const ROWS = [row(1, 'z21'), row(2, 'a11'), row(3, 'a11'), row(4, 'a21'), row(5, 'r1')]
const run = (rows, extra) => simulateAxis({ version: 1, team: TEAM, rows, critMode: 'expect', ...(extra ?? {}) })
const hits = (result) => result.hits.map((hit) => hit.dmg)
const lihuoOf = (result) => result.resourceStateLedger.map((rec) => [
  rec.rowIndex, rec.before?.['长离']?.lihuo ?? null, rec.after?.['长离']?.lihuo ?? null,
])
const clone = (value) => JSON.parse(JSON.stringify(value))
const base = run(ROWS)
const enabled = (pkg) => run(ROWS, { resourceModel: pkg, resourceModelRuntime: 1 })

test('前提：生产编译器现编出的长离包合规，试点条目就是 kind=count 的 lihuo（三条写规则全常量）', () => {
  assert.equal(compiled.ok, true, '编译门槛必须全过（否则夹具本身不可信）')
  assert.ok(pilotPkg, '编译产物里必须有 长离 角色包')
  assert.equal(pilotPkg.migration.validated.ok, true, '包体必须过生产校验器 validateModel')
  const lihuo = pilotPkg.bundle.resources.find((item) => item.key === 'lihuo')
  assert.equal(lihuo.kind, 'count')
  assert.equal(lihuo.max.value, 4)
  assert.deepEqual(lihuo.legacy.ruleIndexes, [0, 1, 2])
  const srcs = pilotPkg.bundle.sources.filter((item) => item.res === '长离.lihuo')
  const uses = pilotPkg.bundle.consumers.filter((item) => item.res === '长离.lihuo')
  assert.deepEqual(srcs.map((item) => [item.legacyRule, item.amount.mode, item.amount.value]), [[0, 'const', 1], [1, 'const', 4]])
  assert.deepEqual(uses.map((item) => [item.legacyRule, item.mode]), [[2, 'clear']])
  // 默认关闭是**注入源码里的常量**（构建期缺省 0），不是调用方自觉
  assert.match(resourceModelRuntimeSource, /RESOURCE_MODEL_RUNTIME_DEFAULT = 0;/)
})

test('① flag 关闭（默认）：给包但不给开关 ⇒ 0 漂移（总伤/逐击/资源账逐位相同，loader 一次未写）', () => {
  const offWithPkg = run(ROWS, { resourceModel: pilotPkg })
  assert.equal(offWithPkg.resourceModelRuntime.enabled, false, '只给包不给开关 ⇒ 不接管')
  assert.equal(offWithPkg.resourceModelRuntime.ok, false)
  assert.equal(offWithPkg.resourceModelRuntime.steps, 0, 'flag 关闭时模型一次都不写')
  assert.equal(offWithPkg.total, base.total)
  assert.equal(offWithPkg.direct, base.direct)
  assert.deepEqual(hits(offWithPkg), hits(base))
  assert.deepEqual(lihuoOf(offWithPkg), lihuoOf(base))
  // 整份结果（除新增的只读读数 resourceModelRuntime）逐位相同：伤害/账本/buff 窗口/异常视图全部在内
  const strip = (result) => {
    const copy = { ...result }
    delete copy.resourceModelRuntime
    return copy
  }
  assert.deepEqual(strip(offWithPkg), strip(base), 'flag 关闭时除只读读数外，结果对象必须逐位相同')
  // 显式 0 与不传同样关闭（开关是唯一入口）
  const explicitOff = run(ROWS, { resourceModel: pilotPkg, resourceModelRuntime: 0 })
  assert.equal(explicitOff.resourceModelRuntime.enabled, false)
  assert.deepEqual(hits(explicitOff), hits(base))
})

test('② flag 开启：试点资源行为与 legacy 逐击相同，且每一条写规则都由模型驱动', () => {
  const on = enabled(pilotPkg)
  assert.equal(on.resourceModelRuntime.enabled, true)
  assert.equal(on.resourceModelRuntime.ok, true)
  assert.deepEqual(on.resourceModelRuntime.errors, [])
  assert.equal(on.resourceModelRuntime.max, 4)
  // 五条写规则各落一次：z21(2) / a11(0) / a11(0) / a21(0) / r1(1)
  assert.deepEqual(on.resourceModelRuntime.ledger.map((entry) => entry.rule), [2, 0, 0, 0, 1])
  assert.equal(on.resourceModelRuntime.steps, 5)
  // 逐击 + 逐行资源值 + 总量全部逐位相同（loader 接管后不产生任何数值差）
  assert.deepEqual(hits(on), hits(base))
  assert.equal(on.total, base.total)
  assert.equal(on.direct, base.direct)
  assert.deepEqual(lihuoOf(on), lihuoOf(base))
  assert.deepEqual(lihuoOf(on), [[0, 4, 0], [1, 0, 1], [2, 1, 2], [3, 2, 3], [4, 3, 4]])
})

test('③ 模型变异：改 generation（a11/a21 +1→+2）⇒ 结果必须变，差异从吃到新值的那一击开始', () => {
  const mutated = clone(pilotPkg)
  const src = mutated.bundle.sources.find((item) => item.legacyRule === 0)
  assert.equal(src.amount.value, 1)
  src.amount.value = 2
  const gen = enabled(mutated)
  assert.equal(gen.resourceModelRuntime.ok, true)
  assert.equal(gen.resourceModelRuntime.steps, 5)
  // 归属判据：z21 与第一记 a11 读的是**本击之前**的快照（模型尚未生效）⇒ 不变；
  //           第二记 a11 起读到 +2 ⇒ 必须变（证明差异来自声称的支路，而不是别处顺手变了）。
  assert.equal(hits(gen)[0], hits(base)[0])
  assert.equal(hits(gen)[1], hits(base)[1])
  assert.notEqual(hits(gen)[2], hits(base)[2])
  assert.ok(gen.total > base.total, '多一层离火 ⇒ 热熔增伤更高 ⇒ 总伤更大')
  assert.deepEqual(lihuoOf(gen), [[0, 4, 0], [1, 0, 2], [2, 2, 4], [3, 4, 4], [4, 4, 4]])
  // 还原（同一份包改回 1）⇒ 逐位复绿（反向自证）
  const restored = clone(mutated)
  restored.bundle.sources.find((item) => item.legacyRule === 0).amount.value = 1
  assert.deepEqual(hits(enabled(restored)), hits(base))
})

test('③ 模型变异：改 consumption（z21 清空 → 扣 3）⇒ 结果必须变，余量影响下一击', () => {
  const mutated = clone(pilotPkg)
  const use = mutated.bundle.consumers.find((item) => item.res === '长离.lihuo')
  assert.equal(use.mode, 'clear')
  use.mode = 'upTo'
  use.amount = { mode: 'const', value: 3 }
  const used = enabled(mutated)
  assert.equal(used.resourceModelRuntime.ok, true)
  assert.notEqual(hits(used)[1], hits(base)[1], 'z21 之后余 1 层 ⇒ 第一记 a11 的加成就不同')
  assert.ok(used.total > base.total)
  assert.deepEqual(lihuoOf(used), [[0, 4, 1], [1, 1, 2], [2, 2, 3], [3, 3, 4], [4, 4, 4]])
})

test('④ 旧轴无新字段兼容：轴行种子 lihuo=0 照旧生效，开关两档逐位相同（模型从引擎值起算）', () => {
  const seededRows = [row(1, 'z21', { lihuo: 0 }), row(2, 'a11'), row(3, 'a11')]
  const off = run(seededRows)
  const on = run(seededRows, { resourceModel: pilotPkg, resourceModelRuntime: 1 })
  assert.equal(on.resourceModelRuntime.ok, true)
  assert.equal(on.resourceModelRuntime.steps, 3)
  assert.deepEqual(hits(on), hits(off))
  assert.deepEqual(lihuoOf(on), lihuoOf(off))
  // 起手值以引擎为准：第 0 行 before 是种子 0（不是声明 init 4）
  assert.equal(lihuoOf(on)[0][1], 0)
})

test('④ 旧轴无新字段兼容：真基准 rotation（长离@c0，12 行）开关两档逐击逐位相同', () => {
  const rotation = JSON.parse(readFileSync(new URL('../../_scripts/baseline/rotations/长离@c0.json', import.meta.url), 'utf8'))
  const rows = rotation.rows.map((item) => ({ ...item, mult: null, times: 1, res: 0 }))
  const off = run(rows)
  const on = run(rows, { resourceModel: pilotPkg, resourceModelRuntime: 1 })
  assert.equal(on.resourceModelRuntime.ok, true)
  assert.ok(on.resourceModelRuntime.steps >= 4, 'rotation 里 a11/a21/z21/r1 都写离火，模型至少要落 4 次')
  assert.deepEqual(hits(on), hits(off))
  assert.equal(on.total, off.total)
  assert.deepEqual(lihuoOf(on), lihuoOf(off))
  assert.ok(lihuoOf(on).some(([, , after]) => after === 4), 'rotation 里应当至少有一行把离火顶到上限 4')
})

test('⑤ 非法模型包 fail-closed：格式/子集/与生产数据不一致/映射不全都不接管，数字逐位与 legacy 相同', () => {
  const cases = []
  const bad = (name, mutate) => {
    const copy = clone(pilotPkg)
    mutate(copy)
    cases.push([name, copy])
  }
  bad('格式不符', (pkg) => { pkg.format = 'ww-resource-model-package/0' })
  bad('scope 不符', (pkg) => { pkg.scope = 'generic' })
  bad('没有试点资源', (pkg) => { pkg.bundle.resources = pkg.bundle.resources.filter((item) => item.key !== 'lihuo') })
  bad('kind 不是 count', (pkg) => { pkg.bundle.resources.find((item) => item.key === 'lihuo').kind = 'stack' })
  bad('带链门', (pkg) => { pkg.bundle.resources.find((item) => item.key === 'lihuo').unlock = { chainMin: 1 } })
  bad('max 与生产数据不一致', (pkg) => { pkg.bundle.resources.find((item) => item.key === 'lihuo').max.value = 5 })
  bad('生成量不是常量', (pkg) => { pkg.bundle.sources.find((item) => item.legacyRule === 0).amount = { mode: 'expr', value: '1' } })
  bad('来源跨角色', (pkg) => { pkg.bundle.sources.find((item) => item.legacyRule === 0).anyChr = true })
  bad('来源带门', (pkg) => { pkg.bundle.sources.find((item) => item.legacyRule === 0).gate = ['res.x > 0'] })
  bad('映射不全（漏一条写规则）', (pkg) => { pkg.bundle.sources = pkg.bundle.sources.filter((item) => item.legacyRule !== 1) })
  bad('映射错位（指向不写该资源的规则）', (pkg) => { pkg.bundle.sources.find((item) => item.legacyRule === 0).legacyRule = 3 })
  bad('消耗方式不在子集', (pkg) => { pkg.bundle.consumers[0].mode = 'ambiguous' })
  for (const [name, pkg] of cases) {
    const result = enabled(pkg)
    assert.equal(result.resourceModelRuntime.enabled, true, name + '：用过开关（应当尝试过）')
    assert.equal(result.resourceModelRuntime.ok, false, name + '：必须判不合规')
    assert.ok(result.resourceModelRuntime.errors.length > 0, name + '：必须给出原因')
    assert.equal(result.resourceModelRuntime.steps, 0, name + '：一次都不许写')
    assert.equal(result.total, base.total, name + '：总伤必须与 legacy 逐位相同')
    assert.deepEqual(hits(result), hits(base), name + '：逐击必须与 legacy 逐位相同')
    assert.deepEqual(lihuoOf(result), lihuoOf(base), name + '：资源账必须与 legacy 逐位相同')
  }
})