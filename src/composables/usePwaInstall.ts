import { computed, ref } from 'vue'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null)
const installed = ref(false)
let listening = false

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const media =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)').matches
      : false
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean }
  return media || navigatorWithStandalone.standalone === true
}

function ensureListeners(): void {
  if (listening || typeof window === 'undefined') return
  listening = true
  installed.value = detectStandalone()

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt.value = event as BeforeInstallPromptEvent
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt.value = null
    installed.value = true
  })
}

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable'

export function usePwaInstall() {
  ensureListeners()
  const canInstall = computed(() => deferredPrompt.value !== null && !installed.value)

  async function install(): Promise<InstallOutcome> {
    const event = deferredPrompt.value
    if (!event) return 'unavailable'
    deferredPrompt.value = null
    try {
      await event.prompt()
      const choice = await event.userChoice
      return choice.outcome === 'accepted' ? 'accepted' : 'dismissed'
    } catch {
      return 'dismissed'
    }
  }

  return {
    canInstall,
    installed,
    install,
  }
}
