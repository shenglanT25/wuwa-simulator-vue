// 技能帧表（segments）的纯函数工具：空白帧表、深拷贝、表单值清洗、单表 JSON 编解码。
// 规格 = 机制交流/114 §2.1；**校验规则的唯一实现**在 skillSegmentValidation.js。
// 这里只负责「形状」与「入参」，不判断对错（判红统一走校验模块，避免两套口径）。
export const SEGMENT_FPS = 60
export const SEGMENT_STATUSES = ['video', 'derived', 'pending-video']
export const FRAME_FIELDS = ['startFrame', 'damageFrame', 'endFrame', 'cancelFromFrame', 'cancelToFrame']
export const frameTableSchema = 'ww-skill-segment/1'

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * 空白帧表（技能没有 segments 时的起点）：
 * 每个 hits 下标一段、帧位全 0、`pending-video` + `calibrated:false`。
 * 全 0 是**结构性占位**（不猜常数）——引擎三重闸不会放行，所以它不会参与计算。
 */
export function blankSegments(hits) {
  const list = Array.isArray(hits) ? hits : []
  return {
    fps: SEGMENT_FPS,
    status: 'pending-video',
    calibrated: false,
    steps: list.map((_, index) => ({
      id: `s${index + 1}`,
      name: `第${index + 1}段`,
      hit: index,
      startFrame: 0, damageFrame: 0, endFrame: 0, cancelFromFrame: 0, cancelToFrame: 0,
    })),
    endFrame: 0,
    source: 'local:frame-editor',
    note: '新建空白帧表：尚未校准，不会参与计算',
  }
}

/** 深拷贝帧表（避免编辑器草案改到缓存/数据源对象）。 */
export function cloneSegments(segments) {
  if (!isRecord(segments)) return null
  return JSON.parse(JSON.stringify(segments))
}

/** 表单值 → 草稿值：空串按 0；非数字原样返回（交给校验判红，不静默改成 0）。 */
export function frameValue(raw) {
  if (raw == null || raw === '') return 0
  const value = Number(raw)
  return Number.isFinite(value) ? value : raw
}

/** 单表导出文本：带 chr/code 便于「导入当前帧表」时核对归属。 */
export function encodeFrameTable(chr, code, segments) {
  return JSON.stringify({ schema: frameTableSchema, chr: String(chr), code: String(code), segments }, null, 2)
}

/** 单表导入：拒绝危险键与非有限数，结构不符时明确报错。 */
export function readFrameTable(text) {
  const data = JSON.parse(String(text).replace(/^\uFEFF/, ''), (key, value) => {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('帧表文件包含不支持的字段')
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('帧表文件包含非有限数值')
    return value
  })
  if (!isRecord(data) || data.schema !== frameTableSchema) throw new Error(`请选择技能帧表 JSON（schema ${frameTableSchema}）`)
  if (typeof data.chr !== 'string' || !data.chr.trim()) throw new Error('帧表文件缺少 chr（角色键）')
  if (typeof data.code !== 'string' || !data.code.trim()) throw new Error('帧表文件缺少 code（技能 id）')
  if (!isRecord(data.segments)) throw new Error('帧表文件缺少 segments')
  return { chr: data.chr.trim(), code: data.code.trim(), segments: data.segments }
}

/** 段表是否是「全 0 占位」（校验 calibrated 与 pending 的一致性时用）。 */
export function allFramesZero(segments) {
  const steps = Array.isArray(segments?.steps) ? segments.steps : []
  if (!steps.length) return true
  if (Number(segments?.endFrame) !== 0) return false
  return steps.every(step => isRecord(step) && FRAME_FIELDS.every(field => step[field] === 0))
}