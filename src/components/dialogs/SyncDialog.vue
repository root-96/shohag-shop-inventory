<script setup>
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <dialog
    :ref="(el) => (store.dialogRefs.connect = el)"
    class="native-dialog"
    closedby="any"
    aria-labelledby="connect-dialog-title"
  >
    <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
      <h2 id="connect-dialog-title" class="h5 mb-0 fw-bold">
        <i class="bi bi-table me-2 text-primary" aria-hidden="true"></i>Google Sheet Sync
      </h2>
      <button type="button" class="btn-close" aria-label="Close" @click="store.closeConnectModal"></button>
    </div>
    <div class="p-3">
      <p class="small text-secondary mb-2">
        আপনার Google Apps Script Web App URL দিন, তাহলে সব ইনভেন্টরি ডাটা সরাসরি Google Sheet-এ সেভ হবে।
      </p>
      <label for="gas-url-input" class="form-label small fw-semibold">Apps Script Web App URL (/exec)</label>
      <input id="gas-url-input" type="url" class="form-control form-control-sm mb-2" :class="{ 'input-dirty': store.draftApiUrl.value !== store.effectiveApiUrl.value }" v-model.trim="store.draftApiUrl.value" placeholder="https://script.google.com/macros/s/.../exec">
      <div class="d-flex flex-wrap gap-2 mt-3">
        <button type="button" class="btn btn-sm btn-primary" @click="store.connectSheet">Connect &amp; Sync</button>
        <button type="button" class="btn btn-sm btn-outline-primary" @click="store.useDefaultSheet">Default Sheet</button>
        <button v-if="store.allowLocalDemo" type="button" class="btn btn-sm btn-outline-secondary" @click="store.useLocalMode">Local Demo Mode</button>
        <button v-if="store.allowLocalDemo" type="button" class="btn btn-sm btn-outline-danger ms-auto" @click="store.resetLocalDemo">Reset Demo</button>
      </div>
      <div v-if="!store.isStandalone.value" class="mt-3 pt-2 border-top d-flex align-items-center justify-content-between gap-2">
        <span class="small text-secondary"><i class="bi bi-phone me-1" aria-hidden="true"></i>হোম স্ক্রিনে অ্যাপ হিসেবে ইনস্টল করুন</span>
        <button type="button" class="btn btn-sm btn-outline-primary text-nowrap" @click="store.installPwa">
          <i class="bi bi-download me-1" aria-hidden="true"></i>Install App
        </button>
      </div>
      <div class="mt-3 pt-2 border-top text-center version-badge num sync-dialog-meta">
        <div>{{ store.shopName.value }} &bull; {{ store.APP_VERSION }} &bull; Updated {{ store.APP_RELEASE_DATE }}</div>
      </div>
    </div>
  </dialog>
</template>
