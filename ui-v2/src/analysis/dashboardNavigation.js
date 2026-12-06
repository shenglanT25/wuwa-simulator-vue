const DASHBOARD_STATE_KEYS = ['tab', 'rangeStart', 'rangeEnd', 'character', 'topLimit', 'buffQuery', 'selectedBuff']
const numberOr = (value, fallback) => Number.isFinite(value) ? value : fallback

// 只有从“命中”页签定位才留下返回上下文；时间线和 Buff 页签仍按普通检查器处理。
export function captureDashboardReturn(state, hit, source, scrollTop) {
  if (source !== 'hits' || !Number.isInteger(hit?.rowIndex) || !Number.isInteger(hit?.hitIndex)) return null
  const saved = {}
  for (const key of DASHBOARD_STATE_KEYS) saved[key] = state[key]
  return { ...saved, tab: 'hits', scrollTop: Math.max(0, numberOr(scrollTop, 0)), hit: { ...hit } }
}

export function restoreDashboardReturn(saved) {
  if (!saved || !saved.hit) return null
  const state = { tab: 'hits' }
  for (const key of DASHBOARD_STATE_KEYS.filter(key => key !== 'tab')) state[key] = saved[key]
  state.topLimit = numberOr(saved.topLimit, 10)
  state.scrollTop = Math.max(0, numberOr(saved.scrollTop, 0))
  state.hit = Number.isInteger(saved.hit?.rowIndex) && Number.isInteger(saved.hit?.hitIndex)
    ? { ...saved.hit } : null
  return state
}

// 重算后优先按命中身份找回；找不到同一击时退回原轴行，再找不到才不自动定位。
export function findReturnHit(saved, topHits) {
  const hit = restoreDashboardReturn(saved)?.hit
  if (!hit) return null
  return topHits.find(item => item.key === hit.key)
    ?? topHits.find(item => item.hitIndex === hit.hitIndex)
    ?? (Number.isInteger(hit.rowIndex) ? { rowIndex: hit.rowIndex, hitIndex: hit.hitIndex } : null)
}
