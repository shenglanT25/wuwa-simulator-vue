#!/usr/bin/env node
/**
 * resource-model-runtime-selftest.mjs — B5b-1 常驻反向自证。
 *
* 正臂：B5a 七类 `--chars` 定向轴子集全部走生产桥，flag off/on 逐位一致且准入 416/416（★ dmg-r5-form-followup 411→412；parallel/dodge-consumers 412→414；qx-energy-formula 起 414→416；dmg-r5-scatter-a 六角色 23 条 + dmg-r3-emptyblocks 渊武/桃祈/维里奈/秧秧 12 条 + dmg-g6-readers 清宵昙体仙身 + 炽霞加麻加辣 2 条 / dmg-res-g3 凌阳狮魂 + 守岸人实论数据 + 折枝三资源 + 散华四造物 9 条 / dmg-g5-readers 露西算法压缩 4 + 露帕赛点沸腾 1 + 尤诺月相 2 共 7 条 / dmg-r4-windows 爱弥斯 4 + 布兰特 2 + 奥古斯塔 2 + 安可 2 + 守岸人 1 共 11 条 / dmg-r5-form-c 釉瑚 2 + 鉴心 2 + 秧秧·玄翎 1 + 景燃 1 + 千咲 3 + 绯雪 2 共 11 条 / dmg-r4-followup 爱弥斯即刻响应 1 + 安可白咩失序 1 + 守岸人坍缩核排程 3 共 5 条 / dmg-r5-readers 卡提希娅窗容器 1 条 / dmg-r5-form-followup 千咲【电锯模式】1 条） *       （★ dmg-r5-form-followup：411 → **412**（千咲【电锯模式】1 条）；★ 284 = dmg-jingran-xingtu 收口；+3 = dmg-dengdeng-light 的 灯灯 `ddSeg`／`ddJgLeft`／`blocked`；

 *        +2 = dmg-linna-patrol 的 琳奈 `linPatrol`／`linLgLast`；+13 = dmg-res-g5 五角色；+9 = dmg-res-g3 四人）。
 * 反臂：逐类摘掉一项 B5a 修复（模型包证据/形状），同角色见证轴必须出现数字差异或 admission blocked；
 *       随后从规范化原文逐字节还原包，并逐字节复跑见证轴结果。
 *
 * 本脚本不写盘、不改生产件；比较器复用 `resource-model-runtime-verify.mjs` 的 `compareRotation`。
 */
import assert from 'node:assert/strict'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { canonicalJson } from './resource-model-compile.mjs'
import { compareRotation, loadRotations } from './resource-model-runtime-verify.mjs'
import { resourceModelPackages } from '../ui-v2/build/resourceModelPackages.js'
import { simulateAxis } from '../ui-v2/src/engine/bridge.js'

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const clone = (value) => JSON.parse(JSON.stringify(value))
const must = (condition, message) => {
  if (!condition) throw new Error(message)
}

const CLASSES = [
  {
    id: 'A',
    name: 'amount 读轴级输入/外参',
    chars: ['千咲', '嘉贝莉娜', '椿', '相里要', '秧秧·玄翎', '穗穗', '莫宁', '达妮娅'],
    chr: '达妮娅',
    key: 'vpor',
    mutation: '删除 vpor#src2.amount.inputs',
    mutate(pkg) {
      const entry = pkg.bundle.sources.find((item) => item.res === '达妮娅.vpor' && item.legacyRule === 6)
      must(entry && Array.isArray(entry.amount.inputs) && entry.amount.inputs.includes('dania_vpor'), 'A 目标 inputs 证据不存在')
      delete entry.amount.inputs
    },
  },
  {
    id: 'B',
    name: '写点 icd 同步',
    chars: ['心', '景燃', '达妮娅'],
    chr: '达妮娅',
    key: 'cores',
    mutation: '删除 cores#set5.icd=12',
    mutate(pkg) {
      const entry = pkg.bundle.stateWrites.find((item) => item.res === '达妮娅.cores' && item.legacyRule === 38)
      must(entry && entry.icd === 12, 'B 目标 icd=12 不存在')
      delete entry.icd
    },
  },
  {
    id: 'C',
    name: 'kind 按数据面优先',
    chars: ['卡提希娅', '安可', '尤诺', '景燃', '爱弥斯', '秧秧·玄翎', '赞妮', '穗穗', '绯雪'],
    chr: '卡提希娅',
    key: '集意层',
    mutation: '把无 stack 宿的 集意层 从 count 改判 stack',
    mutate(pkg) {
      const res = pkg.bundle.resources.find((item) => item.key === '集意层')
      const pilot = pkg.migration.pilots.find((item) => item.key === '集意层')
      must(res && res.kind === 'count' && pilot && pilot.kind === 'count', 'C 目标 count 不存在')
      res.kind = 'stack'
      pilot.kind = 'stack'
    },
  },
  {
    id: 'D',
    name: 'flag 仅允许 clear 消耗',
    chars: ['仇远', '达妮娅'],
    chr: '达妮娅',
    key: 'pbBurst',
    mutation: '把 pbBurst#use1 的 clear 改成数值 all',
    mutate(pkg) {
      const entry = pkg.bundle.consumers.find((item) => item.res === '达妮娅.pbBurst')
      must(entry && entry.mode === 'clear', 'D 目标 clear 不存在')
      entry.mode = 'all'
    },
  },
  {
    id: 'E',
    name: '零写资源三态证据',
    chars: ['今汐', '弗洛洛', '绯雪', '莫宁'],
    chr: '今汐',
    key: '韶光',
    mutation: '删除 韶光.engineGain=DATA_RES_GAIN',
    mutate(pkg) {
      const res = pkg.bundle.resources.find((item) => item.key === '韶光')
      must(res && res.engineGain === 'DATA_RES_GAIN', 'E 目标 engineGain 证据不存在')
      delete res.engineGain
    },
  },
  {
    id: 'F',
    name: '动态开窗写法',
    chars: ['凌阳', '莫特斐'],
    chr: '凌阳',
    key: 'xing',
    // ★ dmg-res-g3（2026-12-12）：行狮窗长改读真【狮魂】⇒ 开窗写点从 legacyRule 2 顺延到 **3**、
    //   表达式改成 `t + (min(上限秒数, 狮魂/速率))`（闸仍是「支持集外的动态写法必须 blocked」）。
    mutation: '把 t + (表达式) 改成支持集外的 t + (表达式) + 1',
    mutate(pkg) {
      const entry = pkg.bundle.stateWrites.find((item) => item.res === '凌阳.xing' && item.legacyRule === 3)
      must(entry && entry.value.value === 't + (min(t <= res.sfx ? 10 : 5, res.狮魂 / (t <= res.sfx ? 10 : 20)))', 'F 目标动态开窗写法不存在')
      entry.value.value = 't + (min(t <= res.sfx ? 10 : 5, res.狮魂 / (t <= res.sfx ? 10 : 20))) + 1'
    },
  },
  {
    id: 'G',
    name: 'refresh 续期',
    chars: ['达妮娅'],
    chr: '达妮娅',
    key: 'entropyUntil',
    mutation: '删除 entropyUntil#set3(rule 36) 的 refresh role',
    mutate(pkg) {
      const entry = pkg.bundle.stateWrites.find((item) => item.res === '达妮娅.entropyUntil' && item.legacyRule === 36)
      must(entry && entry.role === 'refresh', 'G 目标 refresh role 不存在')
      delete entry.role
    },
  },
]

function runOne(rotation, pkg, targetKey) {
  const compared = compareRotation(rotation.rot, pkg === undefined ? undefined : [pkg], simulateAxis)
  const target = compared.on.resourceModelRuntime.packages.find((pack) => pack.chr === pkg?.chr && pack.key === targetKey)
  const blocked = compared.on.resourceModelRuntime.admission.blocked > 0 || target?.ok === false
  return { ...compared, blocked, target }
}

function assertGreen(reading, label, expectedSupported = 416) {   // ★ qx-energy-formula：千咲 sawUntil/qxMxBan 两条 ⇒ 412 → 414；parallel/dodge-consumers 412 → 414（秧秧·玄翎 dodgeWin ＋ 丹瑾 djDodge）⇒ 合入后 416
  assert.equal(reading.ok, true, `${label}：flag off/on 数字必须逐位一致（${reading.problems.join('；')}）`)
  assert.equal(reading.blocked, false, `${label}：准入必须无 blocked`)
  assert.equal(reading.on.resourceModelRuntime.admission.supported, expectedSupported, `${label}：准入 supported 必须为 ${expectedSupported}`)
}

function runClass(spec, rotations, packages) {
  const pkg = packages.find((item) => item.chr === spec.chr)
  must(pkg, `${spec.id} 找不到生产包 ${spec.chr}`)
  must(pkg.migration.pilots.some((item) => item.key === spec.key), `${spec.id} 找不到资源 ${spec.chr}.${spec.key}`)
  const pristineText = canonicalJson(pkg)
  const pristineBytes = Buffer.from(pristineText, 'utf8')
  const pristine = JSON.parse(pristineText)
  const classRotations = rotations.filter((item) => spec.chars.includes(item.rot.chr))
  must(classRotations.length > 0, `${spec.id} --chars 子集为空`)

  // 正臂：与 B5a 相同的七类 --chars 子集，全部走生产内联包。
  const baseline = classRotations.map((item) => runOne(item))
  baseline.forEach((reading, index) => assertGreen(reading, `${spec.id} baseline ${classRotations[index].id}`))

  // 见证轴：只给目标角色生产包，先存下逐字节结果，供改坏/还原对拍。
  const witness = classRotations.filter((item) => item.rot.chr === spec.chr)
  must(witness.length > 0, `${spec.id} 没有目标角色见证轴`)
  const witnessBaseline = witness.map((item) => runOne(item, pristine, spec.key))
  witnessBaseline.forEach((reading, index) => assertGreen(reading, `${spec.id} witness-baseline ${witness[index].id}`, pkg.migration.pilots.length))
  const witnessBytes = witnessBaseline.map((reading) => Buffer.from(JSON.stringify(reading.on), 'utf8'))

  // 反臂：摘掉该项 B5a 修复；数字差异或 fail-closed blocked 都算红。
  const broken = clone(pkg)
  spec.mutate(broken)
  assert.notEqual(canonicalJson(broken), pristineText, `${spec.id} 改坏必须真的改变生产包`)
  const mutated = witness.map((item) => runOne(item, broken, spec.key))
  const red = mutated.map((reading, index) => ({
    id: witness[index].id,
    red: !reading.ok || reading.blocked,
    diff: !reading.ok,
    blocked: reading.blocked,
    reason: reading.target?.errors?.[0] || reading.problems[0] || '',
  }))
  assert.ok(red.some((item) => item.red), `${spec.id} 改坏后没有一条见证轴报红（断言无效）`)
  assert.ok(red.every((item) => item.red), `${spec.id} 改坏后仍有见证轴未报红：${red.filter((item) => !item.red).map((item) => item.id).join(',')}`)

  // 还原臂：从规范化原文逐字节重建，并逐字节复跑见证轴。
  const restored = JSON.parse(pristineText)
  const restoredBytes = Buffer.from(canonicalJson(restored), 'utf8')
  assert.equal(Buffer.compare(pristineBytes, restoredBytes), 0, `${spec.id} 包还原后必须与原文逐字节相同`)
  const restoredReadings = witness.map((item) => runOne(item, restored, spec.key))
  restoredReadings.forEach((reading, index) => {
    assertGreen(reading, `${spec.id} restored ${witness[index].id}`, pkg.migration.pilots.length)
    assert.equal(Buffer.compare(witnessBytes[index], Buffer.from(JSON.stringify(reading.on), 'utf8')), 0,
      `${spec.id} restored ${witness[index].id}：结果必须与改坏前逐字节相同`)
  })

  // 七类子集在还原包上再完整复绿一次（其它角色仍走生产包；目标角色显式还原包）。
  const restoredSubset = classRotations.map((item) => runOne(item, item.rot.chr === spec.chr ? restored : undefined, spec.key))
  restoredSubset.forEach((reading, index) => assertGreen(reading, `${spec.id} restored-subset ${classRotations[index].id}`,
classRotations[index].rot.chr === spec.chr ? pkg.migration.pilots.length : 416))

  return {
    id: spec.id,
    name: spec.name,
    chars: spec.chars.length,
    axes: classRotations.length,
    witness: witness.length,
    mutation: spec.mutation,
    red: red.filter((item) => item.red).length,
    blocked: red.filter((item) => item.blocked).length,
    diffs: red.filter((item) => item.diff).length,
    firstReason: red.find((item) => item.red)?.reason || '',
    packageBytes: pristineBytes.length,
  }
}

function main() {
  const rotations = loadRotations()
  const packages = resourceModelPackages({ ws: WS })
  const results = []
  const failures = []
  for (const spec of CLASSES) {
    try {
      const result = runClass(spec, rotations, packages)
      results.push(result)
      process.stdout.write(`[selftest] ${result.id} PASS ${result.name}｜chars=${result.chars} axes=${result.axes} witness=${result.witness} red=${result.red} blocked=${result.blocked} diff=${result.diffs} packageBytes=${result.packageBytes}\n`)
      process.stdout.write(`  mutation: ${result.mutation}\n`)
      process.stdout.write(`  first-red: ${result.firstReason}\n`)
    } catch (error) {
      failures.push({ id: spec.id, error: error.stack || String(error) })
      process.stdout.write(`[selftest] ${spec.id} FAIL ${error.message}\n`)
    }
  }
  const axes = results.reduce((sum, item) => sum + item.axes, 0)
  process.stdout.write(`[resource-model-runtime-selftest] classes=${CLASSES.length} passed=${results.length} failed=${failures.length} axes=${axes}\n`)
  if (failures.length) {
    for (const failure of failures) process.stdout.write(`  ✗ ${failure.id}: ${failure.error}\n`)
    return 1
  }
  process.stdout.write('结论：✓ 七类定向轴全绿；七项改坏必红；包与结果均逐字节还原\n')
  return 0
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main()
  } catch (error) {
    process.stdout.write(`[resource-model-runtime-selftest] ERR ${error && error.stack}\n`)
    process.exitCode = 2
  }
}
