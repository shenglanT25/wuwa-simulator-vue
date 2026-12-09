import assert from 'node:assert/strict'
import test from 'node:test'
import { allFramesZero, blankSegments } from '../src/rotation/skillSegmentFrames.js'
import { assertSegments, segmentsValid, validateSegments } from '../src/rotation/skillSegmentValidation.js'

// 帧表校验（parallel/skill-segments-frame-editor）：纯函数层，逐条钉住派单「五、校验」的规则。
// 判据写法：合法表必须 0 条；每条非法只改一处，并**点名**预期错误里的关键词（防止"改了别处"假红）。

const legal = () => ({
  fps: 60, status: 'video', calibrated: true,
  steps: [
    { id: 's1', name: '第1段', hit: 0, startFrame: 0, damageFrame: 9, endFrame: 24, cancelFromFrame: 15, cancelToFrame: 24 },
    { id: 's2', name: '第2段', hit: 1, startFrame: 24, damageFrame: 30, endFrame: 45, cancelFromFrame: 45, cancelToFrame: 45 },
  ],
  endFrame: 45, source: 'video:probe.mp4#frame1831', note: 'probe',
})
const errorsOf = (patch, options) => {
  const table = legal()
  patch(table)
  return validateSegments(table, options)
}
const has = (errors, keyword) => errors.some(message => message.includes(keyword))

test('合法帧表通过；calibrated 的四种状态组合与空白帧表都按规则判定', () => {
  assert.deepEqual(validateSegments(legal(), { hitsCount: 2 }), [])
  assert.equal(segmentsValid(legal(), { hitsCount: 2 }), true)
  // 空白帧表（无 segments 的技能按 hits 生成）：pending-video + calibrated:false + 全 0 ⇒ 合法
  const blank = blankSegments([198.81, 795.24])
  assert.equal(blank.steps.length, 2)
  assert.deepEqual(blank.steps.map(step => [step.hit, step.damageFrame]), [[0, 0], [1, 0]])
  assert.deepEqual(validateSegments(blank, { hitsCount: 2 }), [])
  assert.equal(allFramesZero(blank), true)
  assert.equal(blank.calibrated, false)
  assert.equal(blank.status, 'pending-video')
  assert.equal(blank.fps, 60)
  assert.equal(blank.endFrame, 0)
})

test('全局字段：fps 必须是正整数且只支持 60，status 枚举、calibrated 布尔', () => {
  assert.ok(has(errorsOf(table => { table.fps = 0 }), 'fps 必须为正整数'))
  assert.ok(has(errorsOf(table => { table.fps = 1.5 }), 'fps 必须为正整数'))
  assert.ok(has(errorsOf(table => { table.fps = 120 }), 'fps 仅支持 60'))
  assert.ok(has(errorsOf(table => { table.status = 'guess' }), 'status 必须是'))
  assert.ok(has(errorsOf(table => { table.calibrated = 'true' }), 'calibrated 必须是布尔值'))
  assert.ok(has(errorsOf(table => { table.steps = [] }), 'steps 必须是非空数组'))
})

test('段数必须等于 hits 段数，hit 下标必须在 0…n-1 且不重复', () => {
  assert.ok(has(errorsOf(table => { table.steps.pop() }, { hitsCount: 2 }), '段数（1）必须等于 hits 段数（2）'))
  assert.ok(has(errorsOf(table => { table.steps[1].hit = 2 }, { hitsCount: 2 }), 'hit 下标必须是 0…1 的整数'))
  assert.ok(has(errorsOf(table => { table.steps[1].hit = -1 }, { hitsCount: 2 }), 'hit 下标必须是 0…1 的整数'))
  assert.ok(has(errorsOf(table => { table.steps[1].hit = 0 }, { hitsCount: 2 }), 'hit 下标 0 重复'))
  // 不给 hitsCount 时按段数当上限：两段都写 hit 0 ⇒ 重复也能抓到
  assert.ok(has(errorsOf(table => { table.steps[1].hit = 0 }), '重复'))
  assert.ok(has(errorsOf(table => { table.steps[0].name = '  ' }), '名称不能为空'))
})

test('帧位必须是非负整数；段内 start ≤ damage ≤ end；取消窗两端都夹在本段内', () => {
  assert.ok(has(errorsOf(table => { table.steps[0].damageFrame = 9.5 }), 'damageFrame 必须是非负整数'))
  assert.ok(has(errorsOf(table => { table.steps[0].endFrame = -1 }), 'endFrame 必须是非负整数'))
  assert.ok(has(errorsOf(table => { table.endFrame = -3 }), 'endFrame 必须是非负整数'))
  assert.ok(has(errorsOf(table => { table.steps[0].damageFrame = 26 }), 'startFrame ≤ damageFrame ≤ endFrame'))
  assert.ok(has(errorsOf(table => { table.steps[0].cancelFromFrame = 8 }), 'cancelFromFrame 必须落在 [damageFrame, endFrame]'))
  assert.ok(has(errorsOf(table => { table.steps[0].cancelFromFrame = 25 }), 'cancelFromFrame 必须落在 [damageFrame, endFrame]'))
  assert.ok(has(errorsOf(table => { table.steps[0].cancelToFrame = 14 }), 'cancelToFrame 必须落在 [cancelFromFrame, endFrame]'))
  assert.ok(has(errorsOf(table => { table.steps[0].cancelToFrame = 25 }), 'cancelToFrame 必须落在 [cancelFromFrame, endFrame]'))
})

test('顺序与不重叠：damageFrame 严格递增、下一段 startFrame ≥ 上一段 endFrame、顶层 endFrame 覆盖取消窗', () => {
  assert.ok(has(errorsOf(table => { table.steps[1].damageFrame = 9; table.steps[1].startFrame = 9 }), 'damageFrame 必须严格大于上一段'))
  assert.ok(has(errorsOf(table => { table.steps[1].startFrame = 20; table.steps[1].damageFrame = 22 }), '与上一段重叠'))
  assert.ok(has(errorsOf(table => { table.endFrame = 30 }), 'endFrame（30）必须 ≥ 所有段的 cancelToFrame 最大值（45）'))
})

test('calibrated 与 status 必须成对：已校准不许全 0，pending 只判全 0 与段数对齐', () => {
  const pendingWithFrames = errorsOf(table => { table.status = 'pending-video' })
  assert.ok(has(pendingWithFrames, 'pending-video 时 calibrated 必须为 false'))
  assert.ok(has(pendingWithFrames, 'pending-video 时帧位必须全为 0'))
  assert.ok(has(pendingWithFrames, '已校准（calibrated）时 status 必须是 video 或 derived'))
  assert.ok(has(errorsOf(table => { table.status = 'pending-video'; table.calibrated = false }), 'pending-video 时帧位必须全为 0'))
  // pending-video 不做段内时序/顺序检查（全 0 时 start = damage = end；与 schema-check S5 的 C8 半段同口径）
  const blank = blankSegments([1, 2, 3])
  assert.deepEqual(validateSegments(blank, { hitsCount: 3 }), [])
  assert.deepEqual(validateSegments({ ...blank, endFrame: 12 }, { hitsCount: 3 }).filter(message => message.includes('全为 0')),
    ['pending-video 时帧位必须全为 0（不得用猜的常数冒充实测）'])
  // 已校准但全 0：点名校准规则
  const zero = legal()
  zero.endFrame = 0
  for (const step of zero.steps) Object.assign(step, { startFrame: 0, damageFrame: 0, endFrame: 0, cancelFromFrame: 0, cancelToFrame: 0 })
  assert.ok(has(validateSegments(zero), '已校准（calibrated）但所有帧位为 0'))
})

test('assertSegments 抛第一条错误并带 label；通过时原样返回', () => {
  assert.throws(() => assertSegments({ ...legal(), fps: 30 }, { label: '帧表覆盖无效（zan|z13）' }), /^Error: 帧表覆盖无效（zan\|z13）：fps 仅支持 60/)
  const table = legal()
  assert.equal(assertSegments(table), table)
})