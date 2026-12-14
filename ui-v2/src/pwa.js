export function supportsPwa(win = globalThis.window) {
  return Boolean(win?.location?.protocol === 'https:'
    || win?.location?.hostname === 'localhost'
    || win?.location?.hostname === '127.0.0.1')
    && 'serviceWorker' in (win?.navigator ?? {})
}

export async function registerPwa({
  win = globalThis.window,
  onInstallPrompt = () => {},
  onUpdateReady = () => {},
  onError = () => {},
} = {}) {
  if (!supportsPwa(win)) return null

  let installEvent = null
  let waitingRegistration = null
  let updateRequested = false
  let disposed = false
  const trackedWorkers = new WeakSet()

  function clearInstallPrompt() {
    installEvent = null
    onInstallPrompt(null)
  }
  function handleBeforeInstall(event) {
    event.preventDefault()
    installEvent = event
    onInstallPrompt(event)
  }
  function handleInstalled() {
    clearInstallPrompt()
    waitingRegistration = null
    onUpdateReady(null)
  }
  function handleControllerChange() {
    if (updateRequested && !disposed && win.navigator.serviceWorker.controller) win.location.reload()
  }
  function trackWorker(registration, worker) {
    if (worker.state === 'installed' && win.navigator.serviceWorker.controller) {
      waitingRegistration = registration
      onUpdateReady(registration)
    }
    if (trackedWorkers.has(worker)) return
    trackedWorkers.add(worker)
    worker.addEventListener('statechange', () => trackWorker(registration, worker))
  }
  function trackRegistration(registration) {
    if (registration.waiting) trackWorker(registration, registration.waiting)
    registration.addEventListener('updatefound', () => trackWorker(registration, registration.installing))
  }

  win.addEventListener('beforeinstallprompt', handleBeforeInstall)
  win.addEventListener('appinstalled', handleInstalled)
  win.navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)

  let registration
  try {
    registration = await win.navigator.serviceWorker.register('./sw.js', { scope: './' })
    if (disposed) return null
    trackRegistration(registration)
  } catch (cause) {
    win.removeEventListener('beforeinstallprompt', handleBeforeInstall)
    win.removeEventListener('appinstalled', handleInstalled)
    win.navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
    onError(cause)
    return null
  }

  return {
    async install() {
      if (!installEvent) return false
      const prompt = installEvent
      installEvent = null
      await prompt.prompt()
      const choice = await prompt.userChoice
      const accepted = choice?.outcome === 'accepted'
      clearInstallPrompt()
      return accepted
    },
    async update() {
      updateRequested = true
      const target = waitingRegistration || await win.navigator.serviceWorker.ready
      if (target.waiting) {
        waitingRegistration = target
        target.waiting.postMessage({ type: 'SKIP_WAITING' })
      }
    },
    dispose() {
      disposed = true
      clearInstallPrompt()
      onUpdateReady(null)
      win.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      win.removeEventListener('appinstalled', handleInstalled)
      win.navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
    },
  }
}
