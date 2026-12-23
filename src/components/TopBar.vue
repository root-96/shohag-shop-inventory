<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <header class="topbar pb-2">
    <div class="container-lg d-flex align-items-center justify-content-between gap-2">
      <div class="d-flex align-items-center gap-2 min-w-0">
        <span class="badge rounded-2 px-2 py-2 flex-shrink-0" style="background: #1E3A8A;">
          <i class="bi bi-boxes" aria-hidden="true"></i>
        </span>
        <div class="min-w-0">
          <h1 class="h6 fw-bold lh-sm mb-0" translate="no">{{ store.shopName.value }}</h1>
          <div class="small text-secondary lh-1">স্টক ও ইনভেন্টরি</div>
        </div>
      </div>
      <div class="d-flex align-items-center gap-1 gap-sm-2 flex-shrink-0">
        <span class="badge" :class="store.isOnline.value ? 'badge-subtle border' : 'text-bg-warning'">
          <i class="bi" :class="store.isOnline.value ? 'bi-wifi text-success' : 'bi-airplane'" aria-hidden="true"></i>
          <span class="d-none d-sm-inline ms-1">{{ store.isOnline.value ? 'Online' : 'Offline' }}</span>
        </span>
        <button v-if="store.canInstallPwa.value" type="button" class="btn btn-sm btn-primary" @click="store.installPwa">
          <i class="bi bi-phone me-1" aria-hidden="true"></i>
          <span class="d-none d-sm-inline">Install</span>
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.openConnectModal">
          <i class="bi bi-table me-1" aria-hidden="true"></i>
          <span class="d-none d-sm-inline">{{ store.modeLabel.value }}</span>
        </button>
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary"
          @click="store.toggleTheme"
          :aria-label="store.resolvedTheme.value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
          :title="store.resolvedTheme.value === 'dark' ? 'Light mode' : 'Dark mode'"
        >
          <i class="bi" :class="store.resolvedTheme.value === 'dark' ? 'bi-sun-fill text-warning' : 'bi-moon-fill'" aria-hidden="true"></i>
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.refreshLive" :disabled="store.syncing.value" aria-label="Sync live data">
          <span v-if="store.syncing.value" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          <i v-else class="bi bi-arrow-repeat" aria-hidden="true"></i>
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.lockNow" aria-label="Lock app" title="Lock">
          <i class="bi bi-lock-fill" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </header>
</template>
