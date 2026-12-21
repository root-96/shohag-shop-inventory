import { computed, nextTick, reactive, ref } from 'vue'
import { STORAGE_KEYS, TABS } from '../utils/constants.js'
import { safeReadStr, safeWriteStr } from '../utils/storage.js'

export function createUiStore() {
  const isOnline = ref(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const activeTab = ref('count')

  function onTabKeydown(event, idx) {
    let nextIdx = idx
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length
    else if (event.key === 'Home') nextIdx = 0
    else if (event.key === 'End') nextIdx = TABS.length - 1
    else return
    event.preventDefault()
    activeTab.value = TABS[nextIdx].id
    nextTick(() => document.getElementById(`tab-${TABS[nextIdx].id}`)?.focus())
  }

  // Mobile Cards / Table view preference
  const mobileTableView = ref(safeReadStr(STORAGE_KEYS.MOBILE_VIEW) === 'table' ? 'table' : 'cards')
  function toggleMobileTableView() {
    mobileTableView.value = mobileTableView.value === 'cards' ? 'table' : 'cards'
    safeWriteStr(STORAGE_KEYS.MOBILE_VIEW, mobileTableView.value)
  }

  // Theme (System / Light / Dark synced with color-scheme meta & cross-tab storage)
  const darkMql =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
  const systemTheme = ref(darkMql?.matches ? 'dark' : 'light')
  const readStoredTheme = () => {
    const v = safeReadStr(STORAGE_KEYS.THEME)
    return v === 'light' || v === 'dark' ? v : 'system'
  }
  const themePref = ref(readStoredTheme())
  const resolvedTheme = computed(() =>
    themePref.value === 'system' ? systemTheme.value : themePref.value
  )

  function applyTheme() {
    const meta = document.querySelector('meta[name="color-scheme"]')
    if (meta) meta.content = themePref.value === 'system' ? 'light dark' : themePref.value
    document.documentElement.dataset.bsTheme = resolvedTheme.value
  }

  function setTheme(mode) {
    themePref.value = mode
    safeWriteStr(STORAGE_KEYS.THEME, mode === 'light' || mode === 'dark' ? mode : '')
    applyTheme()
  }

  function toggleTheme() {
    const target = resolvedTheme.value === 'dark' ? 'light' : 'dark'
    setTheme(target === systemTheme.value ? 'system' : target)
  }

  // Dialog refs
  const dialogRefs = reactive({
    quickAdd: null,
    connect: null,
    install: null,
    confirm: null
  })

  // Toast popover
  const toastEl = ref(null)
  const toastState = reactive({ open: false, title: '', type: 'success' })
  let toastTimer = null

  const toastIcon = computed(() => {
    if (toastState.type === 'warning') return 'bi-exclamation-triangle-fill text-warning'
    if (toastState.type === 'error') return 'bi-x-circle-fill text-danger'
    if (toastState.type === 'info') return 'bi-info-circle-fill text-primary'
    return 'bi-check-circle-fill text-success'
  })

  function showToast(title, type = 'success') {
    toastState.title = title
    toastState.type = type
    toastState.open = true
    clearTimeout(toastTimer)
    const el = toastEl.value
    if (el && typeof el.showPopover === 'function') {
      try {
        if (!el.matches(':popover-open')) el.showPopover()
      } catch {}
    }
    toastTimer = setTimeout(() => {
      toastState.open = false
      if (el && typeof el.hidePopover === 'function') {
        try {
          if (el.matches(':popover-open')) el.hidePopover()
        } catch {}
      }
    }, 2600)
  }

  // Confirm / alert dialog promise wrapper
  const confirmState = reactive({
    title: '',
    message: '',
    confirmText: 'ঠিক আছে',
    cancelText: '',
    danger: false
  })

  function showDialog({ title, message, confirmText = 'ঠিক আছে', cancelText = '', danger = false }) {
    const dlg = dialogRefs.confirm
    if (!dlg) return Promise.resolve(false)
    confirmState.title = title
    confirmState.message = message
    confirmState.confirmText = confirmText
    confirmState.cancelText = cancelText
    confirmState.danger = danger
    return new Promise((resolve) => {
      const onClose = () => {
        const val = dlg.returnValue
        dlg.returnValue = ''
        resolve(val === 'confirm')
      }
      dlg.addEventListener('close', onClose, { once: true })
      dlg.showModal()
    })
  }

  // PWA install prompt handling
  const isGasHosted = Boolean(
    typeof window !== 'undefined' && window.google && window.google.script && window.google.script.run
  )
  const deferredInstallPrompt = ref(
    typeof window !== 'undefined' ? window.__deferredInstallPrompt || null : null
  )
  const installPromptSeen = ref(safeReadStr(STORAGE_KEYS.INSTALL_SEEN) === 'true')
  const isIos =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent || '')
  const isStandalone = ref(
    typeof window !== 'undefined' &&
      (window.matchMedia?.('(display-mode: standalone)').matches ||
        window.navigator?.standalone === true)
  )
  const canInstallPwa = computed(() => Boolean(deferredInstallPrompt.value) && !isStandalone.value)
  let installPopupTimer = null

  function markInstallPromptSeen() {
    installPromptSeen.value = true
    safeWriteStr(STORAGE_KEYS.INSTALL_SEEN, 'true')
  }

  function showInstallPopupOnce() {
    if (installPromptSeen.value || isStandalone.value || isGasHosted) return
    if (
      dialogRefs.connect?.open ||
      dialogRefs.confirm?.open ||
      dialogRefs.quickAdd?.open ||
      dialogRefs.install?.open
    ) {
      return
    }
    markInstallPromptSeen()
    dialogRefs.install?.showModal()
  }

  function scheduleInstallPopup(delayMs = 1200) {
    if (installPromptSeen.value || isStandalone.value || isGasHosted) return
    clearTimeout(installPopupTimer)
    installPopupTimer = setTimeout(showInstallPopupOnce, delayMs)
  }

  function closeInstallModal() {
    markInstallPromptSeen()
    const dlg = dialogRefs.install
    if (dlg && dlg.open) {
      dlg.close()
      dlg.returnValue = ''
    }
  }

  function closeConnectModal() {
    const dlg = dialogRefs.connect
    if (dlg && dlg.open) {
      dlg.close()
      dlg.returnValue = ''
    }
  }

  async function installPwa() {
    markInstallPromptSeen()
    const promptEvent = deferredInstallPrompt.value || window.__deferredInstallPrompt
    if (!promptEvent) {
      closeConnectModal()
      dialogRefs.install?.showModal()
      return
    }
    closeInstallModal()
    closeConnectModal()
    promptEvent.prompt()
    const choice = await promptEvent.userChoice.catch(() => ({ outcome: 'dismissed' }))
    deferredInstallPrompt.value = null
    window.__deferredInstallPrompt = null
    if (choice?.outcome === 'accepted') {
      showToast('অ্যাপ ইনস্টল শুরু হয়েছে!', 'success')
    }
  }

  return {
    isOnline,
    activeTab,
    tabs: TABS,
    onTabKeydown,
    mobileTableView,
    toggleMobileTableView,
    darkMql,
    systemTheme,
    themePref,
    resolvedTheme,
    readStoredTheme,
    applyTheme,
    setTheme,
    toggleTheme,
    dialogRefs,
    toastEl,
    toastState,
    toastIcon,
    showToast,
    confirmState,
    showDialog,
    isGasHosted,
    deferredInstallPrompt,
    installPromptSeen,
    isIos,
    isStandalone,
    canInstallPwa,
    markInstallPromptSeen,
    showInstallPopupOnce,
    scheduleInstallPopup,
    closeInstallModal,
    closeConnectModal,
    installPwa
  }
}
