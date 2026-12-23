<script setup>
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAppStore } from './composables/useAppStore.js'
import { STORAGE_KEYS } from './utils/constants.js'
import PinLockScreen from './components/PinLockScreen.vue'
import TopBar from './components/TopBar.vue'
import ValuationBar from './components/ValuationBar.vue'
import AppTabs from './components/AppTabs.vue'
import CountTab from './components/CountTab.vue'
import CatalogTab from './components/CatalogTab.vue'
import ToastPopover from './components/ToastPopover.vue'
import QuickAddDialog from './components/dialogs/QuickAddDialog.vue'
import SyncDialog from './components/dialogs/SyncDialog.vue'
import InstallDialog from './components/dialogs/InstallDialog.vue'
import ConfirmDialog from './components/dialogs/ConfirmDialog.vue'

const ReportTab = defineAsyncComponent(() => import('./components/ReportTab.vue'))

const store = useAppStore()
const reportLoaded = ref(store.activeTab.value === 'report')
let listenerController = null

watch(
  () => store.activeTab.value,
  (tab) => {
    if (tab === 'report') reportLoaded.value = true
  }
)

function setupLightDismissFallback(signal) {
  if ('closedBy' in HTMLDialogElement.prototype) return
  const dialogs = document.querySelectorAll('dialog[closedby="any"]')
  const outside = (e, dlg) => {
    const r = dlg.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }
  dialogs.forEach((dlg) => {
    let pressedOutside = false
    dlg.addEventListener(
      'pointerdown',
      (e) => {
        pressedOutside = dlg.open && outside(e, dlg)
      },
      { signal }
    )
    dlg.addEventListener(
      'pointerup',
      (e) => {
        if (pressedOutside && dlg.open && outside(e, dlg)) dlg.close()
        pressedOutside = false
      },
      { signal }
    )
  })
}

onMounted(async () => {
  listenerController = new AbortController()
  const { signal } = listenerController

  store.applyTheme()
  if (store.darkMql) {
    store.darkMql.addEventListener(
      'change',
      (e) => {
        store.systemTheme.value = e.matches ? 'dark' : 'light'
        store.applyTheme()
      },
      { signal }
    )
  }

  window.addEventListener(
    'storage',
    (e) => {
      if (e.key === STORAGE_KEYS.THEME) {
        store.themePref.value = store.readStoredTheme()
        store.applyTheme()
      }
    },
    { signal }
  )

  document.addEventListener(
    'wheel',
    () => {
      const el = document.activeElement
      if (el && el.tagName === 'INPUT' && el.type === 'number') el.blur()
    },
    { passive: true, signal }
  )

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'visible') store.refreshTodayDate()
    },
    { signal }
  )
  window.addEventListener('focus', store.refreshTodayDate, { signal })

  window.addEventListener(
    'beforeunload',
    (e) => {
      if (store.catalogDirty.value) {
        e.preventDefault()
        e.returnValue = ''
      }
    },
    { signal }
  )

  window.addEventListener(
    'online',
    () => {
      store.isOnline.value = true
    },
    { signal }
  )
  window.addEventListener(
    'offline',
    () => {
      store.isOnline.value = false
    },
    { signal }
  )

  setupLightDismissFallback(signal)

  window.addEventListener(
    'beforeinstallprompt',
    (e) => {
      e.preventDefault()
      window.__deferredInstallPrompt = e
      store.deferredInstallPrompt.value = e
      store.scheduleInstallPopup(400)
    },
    { signal }
  )
  window.addEventListener(
    'appinstalled',
    () => {
      store.markInstallPromptSeen()
      store.closeInstallModal()
      store.deferredInstallPrompt.value = null
      window.__deferredInstallPrompt = null
      store.isStandalone.value = true
      store.showToast('অ্যাপ ইনস্টল হয়েছে!', 'success')
    },
    { signal }
  )

  if (window.__deferredInstallPrompt) store.scheduleInstallPopup(400)
  else store.scheduleInstallPopup(1200)

  if (store.allowLocalDemo && !store.effectiveApiUrl.value && store.db.config) {
    if (!store.db.config.App_PIN) store.db.config.App_PIN = '1234'
  }
  store.loadDateIntoForm(store.selectedDate.value)

  if (store.isUnlocked.value && store.isRemoteMode.value) {
    store.loadingLive.value = true
    try {
      const data = await store.callBackend('bootstrap')
      if (data) store.applyServerData(data)
    } catch (err) {
      store.showToast(err.message || 'Offline / sync failed', 'warning')
    } finally {
      store.loadingLive.value = false
    }
  }
})

onBeforeUnmount(() => {
  if (listenerController) {
    listenerController.abort()
    listenerController = null
  }
})
</script>

<template>
  <PinLockScreen v-if="!store.isUnlocked.value" />

  <template v-else>
    <main v-if="store.loadingLive.value" class="pin-gate d-flex align-items-center justify-content-center p-3">
      <div class="ledger-card p-4 text-center" style="max-width: 340px; width: 100%;">
        <div class="spinner-border text-primary mb-3" role="status" aria-label="Loading live data"></div>
        <h1 class="h6 fw-bold mb-1" translate="no">{{ store.shopName.value }}</h1>
        <p class="small text-secondary mb-0">Google Sheet থেকে লাইভ স্টক ডাটা লোড হচ্ছে…</p>
      </div>
    </main>

    <template v-else>
      <TopBar />
      <ValuationBar v-if="store.activeTab.value === 'count'" />

      <main class="container-lg py-3">
        <AppTabs />

        <CountTab v-show="store.activeTab.value === 'count'" />
        <ReportTab v-if="reportLoaded" v-show="store.activeTab.value === 'report'" />
        <CatalogTab v-show="store.activeTab.value === 'catalog'" />
      </main>

      <!-- Mobile Fixed Bottom Save Dock -->
      <div class="mobile-save-dock d-md-none" v-if="store.activeTab.value === 'count'">
        <div class="d-flex align-items-center justify-content-between gap-2">
          <div>
            <div class="small text-secondary lh-1">
              মোট ইনভেস্ট
              <span v-if="store.cachedEditCount.value > 0" class="text-warning fw-semibold">· {{ store.cachedEditCount.value }} ক্যাশড</span>
            </div>
            <div class="fw-bold num fs-6">{{ store.fmtMoney(store.liveTotalInvested.value) }}</div>
          </div>
          <button type="button" class="btn btn-primary fw-semibold px-4" :disabled="store.saving.value" @click="store.saveCount">
            <span v-if="store.saving.value" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
            <i v-else class="bi bi-floppy me-1" aria-hidden="true"></i>
            {{ store.saving.value ? 'Saving…' : 'Save Stocktake' }}
          </button>
        </div>
      </div>
    </template>
  </template>

  <QuickAddDialog />
  <SyncDialog />
  <InstallDialog />
  <ConfirmDialog />
  <ToastPopover />
</template>
