import { onScopeDispose, ref } from 'vue'

export const COPY_LOCK_MS = 1200
export const COPY_HIGHLIGHT_MS = 2500

function seconds(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '0'
  return number.toFixed(2).replace(/\.?0+$/, '')
}

export function copySuccessMessage(result) {
  return `已复制 ${result.copies} 份循环段，新增 ${result.addedRows} 行，轴末 ${seconds(result.from)} → ${seconds(result.to)} 秒`
}

export function useAxisCopyFeedback(focusRow) {
  const notice = ref('')
  const highlightedKey = ref(null)
  const copying = ref(false)
  let lockTimer = null
  let highlightTimer = null

  function clearTimers() {
    if (lockTimer) clearTimeout(lockTimer)
    if (highlightTimer) clearTimeout(highlightTimer)
    lockTimer = null
    highlightTimer = null
  }
  function accept(result) {
    if (!result?.ok) return false
    clearTimers()
    notice.value = copySuccessMessage(result)
    highlightedKey.value = result.firstKey ?? null
    copying.value = true
    focusRow?.(result.firstKey)
    lockTimer = setTimeout(() => { copying.value = false; lockTimer = null }, COPY_LOCK_MS)
    highlightTimer = setTimeout(() => { highlightedKey.value = null; highlightTimer = null }, COPY_HIGHLIGHT_MS)
    return true
  }
  function clear() {
    clearTimers()
    notice.value = ''
    highlightedKey.value = null
    copying.value = false
  }
  onScopeDispose(clearTimers)
  return { notice, highlightedKey, copying, accept, clear }
}
