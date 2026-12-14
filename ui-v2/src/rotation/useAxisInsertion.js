import { nextTick, onBeforeUnmount, ref } from 'vue'

export function useAxisInsertion(props, drawer, focusRow, getInspectedKey) {
  const notice = ref('')
  const highlightedKey = ref(null)
  let timer

  function clearHighlight() {
    clearTimeout(timer)
    highlightedKey.value = null
  }
  async function announceInsertion(key, previousStep) {
    await nextTick()
    const row = props.rows.find(item => item.key === key)
    if (!row) return
    const member = props.members.find(item => [item.key, item.name].includes(row.chr))
    const skill = member?.skills.find(item => item.id === row.skill)
    const label = row.skill === '进战' ? '进战标记' : skill?.name ?? row.skill
    notice.value = `${previousStep ? `已在第 ${previousStep} 步后 0.5 秒` : '已在轴首 0.5 秒'}插入「${label}」`
    highlightedKey.value = key
    focusRow(key)
    clearTimeout(timer)
    timer = setTimeout(() => { highlightedKey.value = null }, 2500)
  }
  function insert(marker, key = getInspectedKey()) {
    const index = key ? props.rows.findIndex(row => row.key === key) : props.rows.length - 1
    const inDrawer = drawer.value.isOpen()
    if (inDrawer && drawer.value.confirmLeave?.() === false) return
    const inserted = props.rotation.insertAfter(key, marker)
    if (inserted == null) return
    announceInsertion(inserted, index >= 0 ? index + 1 : props.rows.length)
    if (inDrawer) drawer.value.close(() => focusRow(inserted), true)
    else focusRow(inserted)
  }
  onBeforeUnmount(clearHighlight)
  return { notice, highlightedKey, insert }
}
