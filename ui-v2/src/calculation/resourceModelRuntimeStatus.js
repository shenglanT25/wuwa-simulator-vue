// 统一资源模型运行时（实验）· 只读状态映射（纯函数，便于单测）
// 输入 = result.resourceModelRuntime（引擎侧的只读诊断，见 build/factorySource.js 的 report()）；
// 输出 = 展示模型。字段缺失（旧结果 / 未开启 / 空对象）一律降级「—」，绝不抛错。
export const RUNTIME_DIM_LABELS = {
  kind: '类型', write: '写口', reader: '读者', unknown: '未知量', target: '目标', window: '窗口', admission: '准入',
}
const NONE = '—'
const DIM_ORDER = Object.keys(RUNTIME_DIM_LABELS)
const isRecord = value => value !== null && typeof value === 'object'
const counted = value => (Number.isFinite(Number(value)) ? Number(value) : NONE)
const sha12 = value => (typeof value === 'string' && /^[0-9a-f]{12}/.test(value) ? value.slice(0, 12) : NONE)
const digest16 = value => (typeof value === 'string' && /^[0-9a-f]{16}$/.test(value) ? value : NONE)

// 开关文字：运行期有值 = 本次被显式指定（1 开启 / 0 关闭）；否则读构建期常量。
// ★ B5c：构建期缺省已是 1（默认开启），所以「没有运行期值」要读成「构建期默认开启」，不能再说「关闭」。
export function runtimeFlagLabel(flag) {
  if (!isRecord(flag)) return NONE
  if (flag.runtime !== null && flag.runtime !== undefined) return `运行期=${flag.runtime}`
  return Number(flag.compiled) === 1 ? '构建期默认开启' : '构建期默认关闭'
}

// 未准入原因取前 2 项：按次数降序，同次数按验收维度顺序（kind → … → admission）。
export function runtimeBlockedTop(blockedReasons) {
  const entries = isRecord(blockedReasons) ? Object.entries(blockedReasons) : []
  return entries
    .filter(([, count]) => Number(count) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]) || DIM_ORDER.indexOf(a[0]) - DIM_ORDER.indexOf(b[0]))
    .slice(0, 2)
    .map(([dim, count]) => ({ dim, label: RUNTIME_DIM_LABELS[dim] ?? dim, count: Number(count) }))
}

// 主角色那一包的源 sha（前 12 位）；该角色没有包（空队伍 / 未接管）就用整场包集合摘要。
function packageSha(packages, chr, fingerprint) {
  const own = packages.find(item => isRecord(item) && !!chr && item.chr === chr && typeof item.sha256 === 'string' && !!item.sha256)
  if (own) return { packageShaSource: '源包', packageSha: sha12(own.sha256) }
  const set = sha12(fingerprint.packageSetDigest)
  return { packageShaSource: set === NONE ? NONE : '包集合', packageSha: set }
}

// runtime = result.resourceModelRuntime，chr = 当前主角色（input.team.main）。
export function runtimeStatusOf(runtime, chr = '') {
  const report = isRecord(runtime) ? runtime : {}
  const flag = isRecord(report.flag) ? report.flag : {}
  const admission = isRecord(report.admission) ? report.admission : {}
  const fingerprint = isRecord(report.fingerprint) ? report.fingerprint : {}
  const supported = counted(admission.supported)
  const blocked = counted(admission.blocked)
  const blockedTop = runtimeBlockedTop(admission.blockedReasons)
  // ★ B5c：flag.effective 改 0/1 读数（与 fingerprint.flag 同源）；旧结果里的布尔 true 仍认。
  const effective = flag.effective === true || Number(flag.effective) === 1
  return {
    enabled: report.enabled === true,
    // 旧结果没有 enabled 字段时状态记「—」，不要谎报关闭。
    stateLabel: report.enabled === true ? '开启' : report.enabled === false ? '关闭' : NONE,
    flagLabel: runtimeFlagLabel(report.flag),
    compiled: Number(flag.compiled) === 1 ? 1 : 0,
    effective,
    effectiveLabel: effective ? '已接管' : '未接管',
    ...packageSha(Array.isArray(report.packages) ? report.packages : [], chr, fingerprint),
    digest: digest16(fingerprint.digest),
    supported,
    blocked,
    total: counted(admission.total),
    admissionLabel: supported === NONE && blocked === NONE ? NONE : `${supported} / ${blocked}`,
    blockedTop,
    blockedSummary: blockedTop.map(item => `${item.label} ${item.count}`).join(' · '),
  }
}
