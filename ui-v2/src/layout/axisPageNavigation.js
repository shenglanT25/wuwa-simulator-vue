import { nextTick, onMounted, onUnmounted, ref } from 'vue'

export const axisPageOf = hash => hash === '#analysis' ? 'analysis' : hash === '#echo-import' ? 'echo-import' : 'axis'
const hashOf = page => page === 'analysis' ? '#analysis' : page === 'echo-import' ? '#echo-import' : '#axis'

export function createAxisPageNavigation(browser, { canLeave = () => true, onSwitch = () => {} } = {}) {
  let hash = browser.location.hash
  let page = axisPageOf(hash)
  function change(nextHash, external) {
    const next = axisPageOf(nextHash)
    if (next === page) {
      if (external) hash = nextHash
      return true
    }
    if (!canLeave(page, next)) {
      if (external) browser.history.replaceState(browser.history.state, '', hash || browser.location.href.split('#')[0])
      return false
    }
    if (!external) browser.history.pushState(null, '', nextHash)
    const previous = page
    page = next
    hash = nextHash
    onSwitch(page, previous)
    return true
  }
  return { go: next => change(hashOf(next), false), sync: () => change(browser.location.hash, true) }
}

export function useAxisPageNavigation(shell, rotation, browser = globalThis.window) {
  const page = ref(axisPageOf(browser?.location?.hash))
  const notice = ref('')
  const scroll = { axis: 0, analysis: 0, 'echo-import': 0 }
  let navigation, scrollRestoration, returnFocus
  const sync = () => navigation?.sync()
  function canLeave(from) {
    if (from !== 'axis') return true
    const dialogs = [...(shell.value?.querySelectorAll('dialog[open]') ?? [])]
    if (dialogs.some(dialog => !dialog.classList.contains('breakdown-drawer'))) {
      notice.value = '请先关闭打开的编辑窗口，再切换页面。'
      return false
    }
    return !dialogs.length || rotation.value?.closeInspector() !== false
  }
  function onSwitch(next, previous) {
    scroll[previous] = browser.scrollY
    page.value = next
    notice.value = ''
    const preferred = next === 'analysis' ? returnFocus : null
    returnFocus = null
    nextTick(() => {
      if (page.value !== next) return
      const heading = shell.value?.querySelector(`[data-axis-page-title="${next}"]`)
      const anchor = preferred?.isConnected && preferred.getClientRects().length ? preferred : heading
      anchor?.focus({ preventScroll: true })
      browser.scrollTo(0, scroll[next])
    })
  }
  onMounted(() => {
    if (!browser) return
    navigation = createAxisPageNavigation(browser, { canLeave, onSwitch })
    scrollRestoration = browser.history.scrollRestoration
    if (scrollRestoration) browser.history.scrollRestoration = 'manual'
    browser.addEventListener('popstate', sync)
    browser.addEventListener('hashchange', sync)
  })
  onUnmounted(() => {
    browser?.removeEventListener('popstate', sync)
    browser?.removeEventListener('hashchange', sync)
    if (scrollRestoration) browser.history.scrollRestoration = scrollRestoration
  })
  function go(next, event) {
    if (event) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return
      event.preventDefault()
    }
    return navigation?.go(next) ?? false
  }
  return { page, notice, go, restoreFocusAt: element => { returnFocus = element } }
}
