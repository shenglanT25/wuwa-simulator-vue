import { onMounted, onUnmounted } from 'vue'

function isTextTarget(target) {
  if (!target) return false
  const tag = target.tagName?.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable === true
}

export function axisHistoryKeyHandler(team, event) {
  if (event.defaultPrevented || event.isComposing || !event.ctrlKey || event.metaKey || event.altKey || isTextTarget(event.target)) return false
  const key = String(event.key || '').toLowerCase()
  if (key === 'z') {
    event.preventDefault()
    if (event.shiftKey) team.redo()
    else team.undo()
    return true
  }
  if (key === 'y') {
    event.preventDefault()
    team.redo()
    return true
  }
  return false
}

// 输入控件保留原生文本撤销；只有非输入焦点才拦截轴向历史快捷键。
export function useAxisHistoryShortcuts(team, enabled = () => true) {
  function onKeyDown(event) { if (enabled()) axisHistoryKeyHandler(team, event) }
  onMounted(() => window.addEventListener('keydown', onKeyDown))
  onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
}
