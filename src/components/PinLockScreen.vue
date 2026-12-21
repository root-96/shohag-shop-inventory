<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <main class="pin-gate d-flex align-items-center justify-content-center min-vh-100 p-3">
    <div class="ledger-card p-4 w-100" style="max-width: 360px;">
      <div class="text-center mb-3">
        <span class="badge rounded-3 p-3 mb-2" style="background: #1E3A8A;">
          <i class="bi bi-boxes fs-4" aria-hidden="true"></i>
        </span>
        <h1 class="h5 fw-bold mb-1">{{ store.shopName.value }}</h1>
        <p id="pin-hint" class="small text-secondary mb-0">ইনভেন্টরি হিসাব দেখতে পিন দিন (দিনে একবার)</p>
      </div>
      <form @submit.prevent="store.unlockWithPin">
        <label for="pin-login" class="visually-hidden">Daily PIN</label>
        <div class="input-group input-group-lg mb-2">
          <input
            id="pin-login"
            name="pin"
            :type="store.showPin.value ? 'text' : 'password'"
            inputmode="numeric"
            maxlength="8"
            autocomplete="current-password"
            enterkeyhint="go"
            spellcheck="false"
            autocapitalize="none"
            required
            :aria-invalid="Boolean(store.pinError.value)"
            :aria-describedby="store.pinError.value ? 'pin-error-msg' : 'pin-hint'"
            class="form-control text-center num fw-bold pin-input"
            v-model.trim="store.pinInput.value"
            placeholder="••••"
            autofocus
          >
          <button
            type="button"
            class="btn btn-outline-secondary"
            :aria-pressed="store.showPin.value"
            :aria-label="store.showPin.value ? 'Hide PIN' : 'Show PIN'"
            @click="store.showPin.value = !store.showPin.value"
          >
            <i class="bi" :class="store.showPin.value ? 'bi-eye-slash' : 'bi-eye'" aria-hidden="true"></i>
          </button>
        </div>
        <div v-if="store.pinError.value" id="pin-error-msg" role="alert" aria-live="assertive" class="alert alert-danger py-2 small text-center mb-2">
          {{ store.pinError.value }}
        </div>
        <button type="submit" class="btn btn-primary btn-lg w-100 fw-semibold" :disabled="store.pinChecking.value">
          <span v-if="store.pinChecking.value" class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
          <i v-else class="bi bi-unlock me-2" aria-hidden="true"></i>
          {{ store.pinChecking.value ? 'যাচাই হচ্ছে...' : 'আনলক করুন (Unlock)' }}
        </button>
      </form>
      <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top small text-secondary">
        <span><i class="bi bi-shield-check me-1" aria-hidden="true"></i>{{ store.modeLabel.value }}</span>
        <div class="d-flex align-items-center gap-2">
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary py-0 px-2"
            @click="store.toggleTheme"
            :aria-label="store.resolvedTheme.value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
            :title="store.resolvedTheme.value === 'dark' ? 'Light mode' : 'Dark mode'"
          >
            <i class="bi" :class="store.resolvedTheme.value === 'dark' ? 'bi-sun-fill text-warning' : 'bi-moon-fill'" aria-hidden="true"></i>
          </button>
          <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" @click="store.openConnectModal">Google Sheet Sync</button>
        </div>
      </div>
    </div>
  </main>
</template>
