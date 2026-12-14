// 技能段表（只读展示）—— 规格 = 机制交流/114 §2.1 / §3.1
//
// 数据来源：`data\角色-技能.js` 的 `segments`（整数帧 @60fps），经 catalog 的 skills[].segments 传入。
// 阶段 1 只到这里：**只读**、不参与计算（引擎仍走 1 条聚合账）。
//
// 三种状态：
//   · "video" / "derived" + calibrated ⇒ 展示前摇 / 判定 / 后摇 / 取消窗；
//   · "pending-video" ⇒ 只展示段号、倍率与协同标记，时间列一律「待校准」，**不编造帧数**；
//   · 无 segments ⇒ 返回 null（调用方不渲染任何东西）。
export const SEGMENT_FPS = 60

/** 帧 → 秒（6 位小数，与引擎 `round(t + frame/60, 6)` 同口径；只用于展示） */
export function frameToSeconds(frame) {
  const value = Number(frame)
  if (!Number.isFinite(value)) return null
  return Math.round((value / SEGMENT_FPS) * 1e6) / 1e6
}

/** 段表归一：把数据侧 segments 变成展示行；不可渲染时返回 null */
export function segmentRows(skill) {
  const segments = skill && skill.segments
  const steps = segments && Array.isArray(segments.steps) ? segments.steps : null
  if (!steps || !steps.length) return null
  const hits = Array.isArray(skill.hits) ? skill.hits : []
  const coop = new Set((Array.isArray(skill.coopSegments) ? skill.coopSegments : []).map(Number))
  const calibrated = segments.calibrated === true && segments.status !== 'pending-video'
  const rows = steps.map((step, index) => {
    const hit = Number(step.hit)
    const startFrame = Number(step.startFrame)
    const damageFrame = Number(step.damageFrame)
    const endFrame = Number(step.endFrame)
    const cancelFromFrame = Number(step.cancelFromFrame)
    const cancelToFrame = Number(step.cancelToFrame)
    return {
      id: String(step.id || `s${index + 1}`),
      name: String(step.name || `第${index + 1}段`),
      hit,
      mult: Number.isFinite(hits[hit]) ? hits[hit] : null,
      coop: coop.has(hit),
      startFrame, damageFrame, endFrame, cancelFromFrame, cancelToFrame,
      // 前摇 = 起手→伤害落地；判定 = 落地那一帧；后摇 = 落地→动作结束；取消窗 = 可取消区间
      windup: calibrated ? frameToSeconds(damageFrame - startFrame) : null,
      damageAt: calibrated ? frameToSeconds(damageFrame) : null,
      recovery: calibrated ? frameToSeconds(endFrame - damageFrame) : null,
      cancelFrom: calibrated ? frameToSeconds(cancelFromFrame) : null,
      cancelTo: calibrated ? frameToSeconds(cancelToFrame) : null,
    }
  })
  return {
    status: String(segments.status || 'pending-video'),
    calibrated,
    rows,
    endFrame: Number(segments.endFrame) || 0,
    endAt: calibrated ? frameToSeconds(Number(segments.endFrame) || 0) : null,
    source: String(segments.source || ''),
    note: String(segments.note || ''),
  }
}

/** 展示用秒文本：6 位小数，去掉多余的 0（0.150000 → 0.15） */
export function formatSeconds(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—'
  return String(Number(Number(value).toFixed(6)))
}