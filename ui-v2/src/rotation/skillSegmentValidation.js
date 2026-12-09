// 技能帧表（segments）的校验：**唯一实现**。三处共用同一份规则：
//   ① `SkillSegmentFrameEditor.vue` 实时提示 + 保存硬拦；② `planFile.js` 方案/工作区导入；
//   ③ `engine/bridge.js` 计算入参。规格 = 机制交流/114 §2.1 + 本批派单「五、校验」。
// 只判「对不对」，不改值（改值/取整在编辑器的输入口做）。返回错误文案数组，空数组 = 通过。
//
// ★ 与生产契约对齐：`pending-video` 只要求「帧位全 0 + 段数/hit 对齐」，**不做段内时序与顺序检查**
//   （全 0 时 start = damage = end，严格递增必然不成立）—— 与 `_scripts/schema-check.mjs` S5 的 C8 半段同口径。
import { FRAME_FIELDS, SEGMENT_STATUSES, allFramesZero } from './skillSegmentFrames.js'

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const isFrame = value => Number.isInteger(value) && value >= 0
const CALIBRATED_STATUSES = ['video', 'derived']

/**
 * 校验一份帧表。
 * options.hitsCount：技能 `hits[]` 的段数（给了就强制 `steps.length === hitsCount`，并限定 hit 下标范围）。
 * options.label：错误文案前缀（例如「帧表覆盖无效（zan|z13）」）。
 */
export function validateSegments(segments, options = {}) {
  const hitsCount = Number.isInteger(options.hitsCount) ? options.hitsCount : null
  if (!isRecord(segments)) return ['帧表必须是对象']
  const errors = []
  if (!Number.isInteger(segments.fps) || segments.fps <= 0) errors.push('fps 必须为正整数')
  else if (segments.fps !== 60) errors.push('fps 仅支持 60（引擎按 60fps 换算帧位）')
  if (!SEGMENT_STATUSES.includes(segments.status)) errors.push('status 必须是 video / derived / pending-video')
  if (typeof segments.calibrated !== 'boolean') errors.push('calibrated 必须是布尔值')
  const steps = segments.steps
  if (!Array.isArray(steps) || !steps.length) return [...errors, 'steps 必须是非空数组']
  const pending = segments.status === 'pending-video'
  const count = steps.length
  if (hitsCount !== null && hitsCount !== count) errors.push(`段数（${count}）必须等于 hits 段数（${hitsCount}）`)
  const hitLimit = hitsCount ?? count
  const seenHits = new Set()
  let previousDamage = null
  steps.forEach((step, index) => {
    const at = `第 ${index + 1} 段`
    if (!isRecord(step)) { errors.push(`${at}必须是对象`); return }
    if (typeof step.name !== 'string' || !step.name.trim()) errors.push(`${at}的名称不能为空`)
    const hit = step.hit
    if (!Number.isInteger(hit) || hit < 0 || hit >= hitLimit) errors.push(`${at}的 hit 下标必须是 0…${hitLimit - 1} 的整数`)
    else if (seenHits.has(hit)) errors.push(`${at}的 hit 下标 ${hit} 重复`)
    else seenHits.add(hit)
    for (const field of FRAME_FIELDS) if (!isFrame(step[field])) errors.push(`${at}的 ${field} 必须是非负整数`)
    // pending-video = 未录帧的结构性占位：只判「全 0」，不判时序（与 schema-check S5 的 C8 半段同口径）。
    if (pending) return
    if (isFrame(step.startFrame) && isFrame(step.damageFrame) && isFrame(step.endFrame) &&
      !(step.startFrame <= step.damageFrame && step.damageFrame <= step.endFrame)) {
      errors.push(`${at}要求 startFrame ≤ damageFrame ≤ endFrame`)
    }
    if (isFrame(step.cancelFromFrame) && isFrame(step.damageFrame) && isFrame(step.endFrame) &&
      !(step.cancelFromFrame >= step.damageFrame && step.cancelFromFrame <= step.endFrame)) {
      errors.push(`${at}的 cancelFromFrame 必须落在 [damageFrame, endFrame]`)
    }
    if (isFrame(step.cancelToFrame) && isFrame(step.cancelFromFrame) && isFrame(step.endFrame) &&
      !(step.cancelToFrame >= step.cancelFromFrame && step.cancelToFrame <= step.endFrame)) {
      errors.push(`${at}的 cancelToFrame 必须落在 [cancelFromFrame, endFrame]`)
    }
    if (isFrame(step.damageFrame)) {
      if (previousDamage !== null && step.damageFrame <= previousDamage) errors.push(`${at}的 damageFrame 必须严格大于上一段`)
      previousDamage = step.damageFrame
    }
    const previous = index > 0 ? steps[index - 1] : null
    if (isRecord(previous) && isFrame(previous.endFrame) && isFrame(step.startFrame) && step.startFrame < previous.endFrame) {
      errors.push(`${at}与上一段重叠（startFrame 必须 ≥ 上一段 endFrame）`)
    }
  })
  const endFrame = segments.endFrame
  if (!isFrame(endFrame)) errors.push('endFrame 必须是非负整数')
  if (pending) {
    // 未录帧：帧位全 0（含顶层 endFrame）—— 不许用猜的常数冒充实测。
    if (!allFramesZero(segments)) errors.push('pending-video 时帧位必须全为 0（不得用猜的常数冒充实测）')
  } else {
    const maxCancelTo = steps.reduce((max, step) => (isRecord(step) && isFrame(step.cancelToFrame) ? Math.max(max, step.cancelToFrame) : max), 0)
    if (isFrame(endFrame) && endFrame < maxCancelTo) errors.push(`endFrame（${endFrame}）必须 ≥ 所有段的 cancelToFrame 最大值（${maxCancelTo}）`)
  }
  // 校准与状态必须成对：已校准 = 有实测帧位；pending-video = 全 0 占位。
  if (segments.calibrated === true) {
    if (!CALIBRATED_STATUSES.includes(segments.status)) errors.push('已校准（calibrated）时 status 必须是 video 或 derived')
    if (allFramesZero(segments)) errors.push('已校准（calibrated）但所有帧位为 0：请填写实测帧位，或取消校准')
  }
  if (pending && segments.calibrated !== false) errors.push('pending-video 时 calibrated 必须为 false')
  return errors
}

export function segmentsValid(segments, options) {
  return validateSegments(segments, options).length === 0
}

/** 保存/入参硬拦用的抛错版本（只抛第一条，附全部条数）。 */
export function assertSegments(segments, options = {}) {
  const errors = validateSegments(segments, options)
  if (errors.length) throw new Error(options.label ? `${options.label}：${errors[0]}` : errors[0])
  return segments
}