<script setup>
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
const iconUrl = `${import.meta.env.BASE_URL}icons/icon-192.png`
</script>

<template>
  <dialog
    :ref="(el) => (store.dialogRefs.install = el)"
    class="native-dialog"
    closedby="any"
    aria-labelledby="install-dialog-title"
    @close="store.markInstallPromptSeen"
  >
    <div class="p-3 border-bottom d-flex align-items-center justify-content-between gap-2">
      <div class="d-flex align-items-center gap-2 min-w-0">
        <img :src="iconUrl" :alt="store.shopName.value + ' icon'" class="install-app-icon" width="38" height="38">
        <div class="min-w-0">
          <h2 id="install-dialog-title" class="h6 mb-0 fw-bold text-truncate">অ্যাপ ইনস্টল করুন (Install App)</h2>
          <div class="small text-secondary text-truncate">{{ store.shopName.value }}</div>
        </div>
      </div>
      <button type="button" class="btn-close" aria-label="Close" @click="store.closeInstallModal"></button>
    </div>
    <div class="p-3">
      <div v-if="store.canInstallPwa.value">
        <p class="small text-secondary mb-3">
          এক ট্যাপেই <strong>{{ store.shopName.value }}</strong> আপনার ফোনের হোম স্ক্রিনে অ্যাপ হিসেবে সেভ করুন।
        </p>
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.closeInstallModal">পরে</button>
          <button type="button" class="btn btn-sm btn-primary fw-semibold" @click="store.installPwa">
            <i class="bi bi-download me-1" aria-hidden="true"></i>Install Now
          </button>
        </div>
      </div>
      <div v-else>
        <p v-if="store.isIos" class="small text-secondary mb-3">
          iPhone / iPad-এ ইনস্টল করতে Safari-এর <strong>Share</strong> বাটনে ট্যাপ করে <strong>Add to Home Screen</strong> চাপুন।
        </p>
        <p v-else class="small text-secondary mb-3">
          অ্যান্ড্রয়েড ফোনে ইনস্টল করতে Chrome Menu (<strong>⋮</strong>) → <strong>Install app / Add to Home screen</strong> চাপুন।
        </p>
        <div class="d-flex justify-content-end">
          <button type="button" class="btn btn-sm btn-primary fw-semibold" @click="store.closeInstallModal">বুঝেছি (Got it)</button>
        </div>
      </div>
    </div>
  </dialog>
</template>
