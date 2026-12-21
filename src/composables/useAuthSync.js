import { computed, reactive, ref, watch } from 'vue'
import {
  DEFAULT_API_URL,
  DEFAULT_CURRENCY,
  DEFAULT_SHOP_NAME,
  EMPTY_DB,
  IS_LOCAL_HOST,
  STORAGE_KEYS
} from '../utils/constants.js'
import { addDaysIso, todayIso } from '../utils/date.js'
import { createSeedDb } from '../utils/demo.js'
import { clone } from '../utils/format.js'
import { safeReadJson, safeReadStr, safeRemove, safeWriteJson, safeWriteStr } from '../utils/storage.js'

const GAS_WRAPPERS = {
  bootstrap: 'apiBootstrap',
  verifyPin: 'apiVerifyPin',
  saveCount: 'apiSaveCount',
  deleteCount: 'apiDeleteCount',
  quickAddItem: 'apiQuickAddItem',
  saveCatalog: 'apiSaveCatalog'
}

export function createAuthSyncStore({
  isGasHosted,
  dialogRefs,
  closeConnectModal,
  showToast,
  showDialog,
  onDataLoaded,
  clearAllDrafts
}) {
  const allowLocalDemo = IS_LOCAL_HOST

  // Clean up legacy unused keys
  safeRemove('ssi_pin_tier')

  const savedMode = allowLocalDemo ? safeReadStr(STORAGE_KEYS.MODE) : 'live'
  const appMode = ref(savedMode === 'demo' ? 'demo' : 'live')
  watch(appMode, (val) => {
    if (allowLocalDemo) safeWriteStr(STORAGE_KEYS.MODE, val)
  })

  const apiUrl = ref(
    allowLocalDemo && appMode.value === 'demo'
      ? ''
      : safeReadStr(STORAGE_KEYS.API_URL) || DEFAULT_API_URL
  )
  watch(apiUrl, (val) => {
    if (val) safeWriteStr(STORAGE_KEYS.API_URL, val)
    else safeRemove(STORAGE_KEYS.API_URL)
  })

  const pinExpiresOn = ref(safeReadStr(STORAGE_KEYS.PIN_EXPIRES_ON))
  const verifiedPin = ref(safeReadStr(STORAGE_KEYS.VERIFIED_PIN))
  watch(pinExpiresOn, (val) => safeWriteStr(STORAGE_KEYS.PIN_EXPIRES_ON, val))
  watch(verifiedPin, (val) => safeWriteStr(STORAGE_KEYS.VERIFIED_PIN, val))

  const localDb = ref(null)
  if (allowLocalDemo) {
    const stored = safeReadJson(STORAGE_KEYS.LOCAL_DB, null)
    localDb.value = stored && Array.isArray(stored.catalog) ? stored : createSeedDb()
  } else {
    safeRemove(STORAGE_KEYS.LOCAL_DB)
    if (!apiUrl.value && DEFAULT_API_URL) apiUrl.value = DEFAULT_API_URL
  }

  const effectiveApiUrl = computed(() =>
    isGasHosted ? '' : apiUrl.value || (allowLocalDemo ? '' : DEFAULT_API_URL)
  )

  const db = reactive(
    allowLocalDemo && !effectiveApiUrl.value ? clone(localDb.value) : clone(EMPTY_DB)
  )

  const saving = ref(false)
  const loadingLive = ref(false)
  const syncing = ref(false)
  const pinInput = ref('')
  const pinError = ref('')
  const pinChecking = ref(false)
  const showPin = ref(false)
  const newPin = ref('')
  const draftApiUrl = ref(apiUrl.value)

  const isUnlocked = computed(
    () =>
      Boolean(verifiedPin.value) &&
      Boolean(pinExpiresOn.value) &&
      todayIso() <= pinExpiresOn.value
  )

  const shopName = computed(() => db.config?.Shop_Name || DEFAULT_SHOP_NAME)
  const currency = computed(() => db.config?.Currency || DEFAULT_CURRENCY)
  const modeLabel = computed(() => {
    if (isGasHosted) return 'Apps Script'
    if (effectiveApiUrl.value) return 'Google Sheet'
    return allowLocalDemo ? 'Local Demo' : 'Not Connected'
  })

  function persistLocalDb() {
    if (allowLocalDemo && !effectiveApiUrl.value) {
      localDb.value = clone(db)
      safeWriteJson(STORAGE_KEYS.LOCAL_DB, localDb.value)
    }
  }

  function applyServerData(data) {
    if (!data) return
    db.config = data.config || db.config
    db.categories = data.categories || []
    db.catalog = data.catalog || []
    db.details = data.details || []
    db.counts = data.counts || []
    onDataLoaded?.()
  }

  function setPinSession(pin, authMeta) {
    const days = Math.max(1, Number(authMeta?.unlockDays || 1))
    verifiedPin.value = pin
    pinExpiresOn.value = addDaysIso(todayIso(), days - 1)
  }

  async function callBackend(action, payload = {}, pinOverride = null) {
    const pin = pinOverride !== null ? pinOverride : verifiedPin.value || pinInput.value
    if (isGasHosted) {
      return new Promise((resolve, reject) => {
        const fn = GAS_WRAPPERS[action]
        const arg = action === 'bootstrap' || action === 'verifyPin' ? pin : { ...payload, pin }
        window.google.script.run
          .withSuccessHandler((res) =>
            res && res.ok ? resolve(res.data || res) : reject(new Error(res?.error || 'Apps Script error'))
          )
          .withFailureHandler((err) => reject(new Error(err?.message || 'Apps Script error')))[fn](arg)
      })
    }
    const url = effectiveApiUrl.value
    if (!url) throw new Error('Apps Script URL সেট করা নেই।')
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, pin, payload }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000)
    })
    const text = await res.text()
    let json
    try {
      json = JSON.parse(text)
    } catch {
      throw new Error('Google Sheet থেকে সঠিক উত্তর পাওয়া যায়নি। Apps Script Deploy চেক করুন।')
    }
    if (!json.ok) throw new Error(json.error || 'Request failed')
    return json.data !== undefined ? json.data : json
  }

  async function fetchOrGasVerify(pin) {
    if (isGasHosted) {
      return new Promise((resolve, reject) => {
        window.google.script.run
          .withSuccessHandler((res) =>
            res && res.ok ? resolve(res) : reject(new Error(res?.error || 'Invalid PIN'))
          )
          .withFailureHandler((err) => reject(new Error(err?.message || 'Apps Script error')))
          .apiBootstrap(pin)
      })
    }
    const res = await fetch(effectiveApiUrl.value, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'bootstrap', pin, payload: {} }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000)
    })
    const json = JSON.parse(await res.text())
    if (!json.ok) throw new Error(json.error || 'Invalid PIN')
    return json
  }

  async function unlockWithPin() {
    pinError.value = ''
    const entered = pinInput.value.trim()
    if (!entered) {
      pinError.value = 'পিন লিখুন'
      return
    }
    if (isGasHosted || effectiveApiUrl.value) {
      pinChecking.value = true
      try {
        const res = await fetchOrGasVerify(entered)
        setPinSession(entered, res.auth)
        applyServerData(res.data)
        pinInput.value = ''
        showToast('স্বাগতম! লাইভ স্টক ডাটা লোড হয়েছে।', 'success')
      } catch (err) {
        pinError.value = err.message || 'ভুল পিন বা নেটওয়ার্ক সমস্যা'
      } finally {
        pinChecking.value = false
      }
      return
    }

    if (!allowLocalDemo) {
      pinError.value = 'প্রথমে Google Sheet Sync থেকে Apps Script URL সেট করুন।'
      return
    }

    const appPin = String(db.config?.App_PIN || '1234').trim()
    if (entered === appPin) {
      setPinSession(entered, { unlockDays: 1 })
    } else {
      pinError.value = 'ভুল পিন! (Local Demo PIN: 1234)'
      return
    }
    pinInput.value = ''
    onDataLoaded?.()
    showToast('Local Demo আনলক হয়েছে', 'success')
  }

  function lockNow() {
    verifiedPin.value = ''
    pinExpiresOn.value = ''
    pinInput.value = ''
    showToast('অ্যাপ লক করা হয়েছে', 'info')
  }

  async function refreshLive() {
    if (!isGasHosted && !effectiveApiUrl.value) {
      showToast(allowLocalDemo ? 'Local Demo মোডে চলছে' : 'Apps Script URL যুক্ত করুন', 'info')
      return
    }
    syncing.value = true
    try {
      const data = await callBackend('bootstrap')
      applyServerData(data)
      showToast('লাইভ ডাটা সিঙ্ক হয়েছে', 'success')
    } catch (err) {
      showToast(err.message || 'সিঙ্ক ব্যর্থ হয়েছে', 'error')
    } finally {
      syncing.value = false
    }
  }

  function openConnectModal() {
    draftApiUrl.value = effectiveApiUrl.value
    dialogRefs.connect?.showModal()
  }

  async function connectSheet() {
    const url = draftApiUrl.value.trim()
    if (!url) {
      showToast('সঠিক Apps Script /exec URL দিন', 'warning')
      return
    }
    appMode.value = 'live'
    apiUrl.value = url
    closeConnectModal()
    if (isUnlocked.value) {
      await refreshLive()
    } else {
      showToast('URL সেভ হয়েছে — এবার পিন দিয়ে আনলক করুন', 'info')
    }
  }

  function useLocalMode() {
    if (!allowLocalDemo) return
    appMode.value = 'demo'
    apiUrl.value = ''
    draftApiUrl.value = ''
    Object.assign(db, clone(localDb.value))
    onDataLoaded?.()
    closeConnectModal()
    showToast('Local Demo মোড চালু হয়েছে', 'info')
  }

  async function useDefaultSheet() {
    appMode.value = 'live'
    apiUrl.value = DEFAULT_API_URL
    draftApiUrl.value = DEFAULT_API_URL
    closeConnectModal()
    if (isUnlocked.value) {
      await refreshLive()
    } else {
      showToast('ডিফল্ট Google Sheet সেট হয়েছে — পিন দিয়ে আনলক করুন', 'info')
    }
  }

  async function resetLocalDemo() {
    if (!allowLocalDemo) return
    const ok = await showDialog({
      title: 'Local Demo রিসেট',
      message: 'Local Demo-র সব ডাটা ও ক্যাশ রিসেট করে নমুনা ডাটা ফিরিয়ে আনতে চান?',
      confirmText: 'রিসেট করুন',
      cancelText: 'বাতিল',
      danger: true
    })
    if (!ok) return
    const fresh = createSeedDb()
    localDb.value = fresh
    safeWriteJson(STORAGE_KEYS.LOCAL_DB, fresh)
    clearAllDrafts?.()
    if (!effectiveApiUrl.value) {
      Object.assign(db, clone(fresh))
      onDataLoaded?.()
    }
    closeConnectModal()
    showToast('Local Demo রিসেট হয়েছে', 'success')
  }

  async function updateAppPin() {
    const nextPin = newPin.value.trim()
    if (nextPin.length < 4) {
      showToast('পিন কমপক্ষে ৪ সংখ্যার হতে হবে', 'warning')
      return
    }
    if (isGasHosted || effectiveApiUrl.value) {
      saving.value = true
      try {
        await callBackend('saveCatalog', { appPin: nextPin })
        setPinSession(nextPin, { unlockDays: 1 })
        newPin.value = ''
        showToast('নতুন দৈনিক পিন আপডেট হয়েছে', 'success')
      } catch (err) {
        showToast(err.message || 'পিন আপডেট ব্যর্থ হয়েছে', 'error')
      } finally {
        saving.value = false
      }
      return
    }
    db.config.App_PIN = nextPin
    setPinSession(nextPin, { unlockDays: 1 })
    newPin.value = ''
    persistLocalDb()
    showToast('পিন আপডেট হয়েছে (Local Demo)', 'success')
  }

  return {
    allowLocalDemo,
    apiUrl,
    effectiveApiUrl,
    db,
    saving,
    loadingLive,
    syncing,
    pinInput,
    pinError,
    pinChecking,
    showPin,
    newPin,
    draftApiUrl,
    isUnlocked,
    shopName,
    currency,
    modeLabel,
    persistLocalDb,
    applyServerData,
    callBackend,
    unlockWithPin,
    lockNow,
    refreshLive,
    openConnectModal,
    connectSheet,
    useLocalMode,
    useDefaultSheet,
    resetLocalDemo,
    updateAppPin
  }
}
