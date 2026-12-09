import { ref } from 'vue'

// 「最新编辑／打开行」视觉聚焦：只记最近一次点开检查器、编辑事件或修改输入的行，
// 切换到下一行后焦点跟随；不写入方案、工作区或任何持久化格式。
export function useRowFocus(props, inspectedKey) {
  const lastEditedKey = ref(null)
  function markEdited(key) {
    if (key != null) lastEditedKey.value = key
    return key
  }
  function updateRow(key, field, value) {
    const ok = props.rotation.updateRow(key, field, value)
    if (ok) markEdited(key)
    return ok
  }
  function applyOverrides(draft) {
    const error = props.rotation.applyRowOverrides(inspectedKey.value, draft)
    if (!error) markEdited(inspectedKey.value)
    return error
  }
  function saveResources(draft, sameSkill) {
    const result = props.rotation.saveRowResources(inspectedKey.value, draft, sameSkill)
    if (!result?.error) markEdited(inspectedKey.value)
    return result
  }
  return { lastEditedKey, markEdited, updateRow, applyOverrides, saveResources }
}