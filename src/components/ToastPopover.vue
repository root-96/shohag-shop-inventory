<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <div
    :ref="(el) => (store.toastEl.value = el)"
    popover="manual"
    role="status"
    aria-live="polite"
    class="app-toast"
    :class="['toast-' + store.toastState.type, { 'toast-open': store.toastState.open }]"
  >
    <div class="d-flex align-items-center gap-2">
      <i class="bi" :class="store.toastIcon.value" aria-hidden="true"></i>
      <span>{{ store.toastState.title }}</span>
    </div>
  </div>
</template>
