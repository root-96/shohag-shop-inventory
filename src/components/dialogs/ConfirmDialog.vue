<script setup>
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <dialog
    :ref="(el) => (store.dialogRefs.confirm = el)"
    class="native-dialog"
    closedby="any"
    aria-labelledby="confirm-dialog-title"
  >
    <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
      <h2 id="confirm-dialog-title" class="h5 mb-0 fw-bold">{{ store.confirmState.title }}</h2>
      <form method="dialog">
        <button type="submit" value="cancel" class="btn-close" aria-label="Close"></button>
      </form>
    </div>
    <div class="p-3">
      <p class="mb-3 text-secondary">{{ store.confirmState.message }}</p>
      <form method="dialog" class="d-flex justify-content-end gap-2">
        <button v-if="store.confirmState.cancelText" type="submit" value="cancel" class="btn btn-sm btn-outline-secondary" autofocus>{{ store.confirmState.cancelText }}</button>
        <button type="submit" value="confirm" class="btn btn-sm" :class="store.confirmState.danger ? 'btn-danger' : 'btn-primary'" :autofocus="!store.confirmState.cancelText">{{ store.confirmState.confirmText }}</button>
      </form>
    </div>
  </dialog>
</template>
