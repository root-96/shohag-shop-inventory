<script setup>
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <dialog
    :ref="(el) => (store.dialogRefs.quickAdd = el)"
    class="native-dialog"
    closedby="any"
    aria-labelledby="quick-add-title"
  >
    <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
      <h2 id="quick-add-title" class="h5 mb-0 fw-bold">
        <i class="bi bi-plus-circle me-2 text-primary" aria-hidden="true"></i>নতুন আইটেম যোগ করুন
      </h2>
      <button type="button" class="btn-close" aria-label="Close" @click="store.closeQuickAddModal"></button>
    </div>
    <form class="p-3" @submit.prevent="store.submitQuickAdd">
      <div class="mb-2">
        <label for="qa-cat" class="form-label small fw-semibold mb-1">ক্যাটাগরি (Category)</label>
        <select v-if="!store.qaUseCustomCat.value && store.allCategories.value.length > 0" id="qa-cat" class="form-select form-select-sm" :class="{ 'input-dirty': store.qaForm.category !== (store.allCategories.value[0] || '') }" v-model="store.qaForm.category" @change="store.onQaCatChange">
          <option v-for="c in store.allCategories.value" :key="c" :value="c">{{ c }}</option>
          <option value="__NEW__">+ নতুন ক্যাটাগরি লিখুন...</option>
        </select>
        <div v-else class="input-group input-group-sm">
          <input id="qa-cat" type="text" class="form-control" :class="{ 'input-dirty': Boolean(store.qaForm.customCategory) }" v-model.trim="store.qaForm.customCategory" placeholder="যেমন: Charger / Cable" required>
          <button v-if="store.allCategories.value.length > 0" type="button" class="btn btn-outline-secondary" @click="store.qaUseCustomCat.value = false" title="তালিকা থেকে নিন">✕</button>
        </div>
      </div>
      <div class="mb-2">
        <label for="qa-name" class="form-label small fw-semibold mb-1">আইটেমের নাম (Item Name)</label>
        <input id="qa-name" type="text" class="form-control form-control-sm" :class="{ 'input-dirty': Boolean(store.qaForm.itemName) }" v-model.trim="store.qaForm.itemName" placeholder="যেমন: Anker 20W Charger" required>
      </div>
      <div class="row g-2 mb-2">
        <div class="col-4">
          <label for="qa-unit" class="form-label small fw-semibold mb-1">ইউনিট</label>
          <select id="qa-unit" class="form-select form-select-sm" :class="{ 'input-dirty': store.qaForm.unit !== 'pcs' }" v-model="store.qaForm.unit">
            <option v-for="u in store.unitOptions" :key="u" :value="u">{{ u }}</option>
          </select>
        </div>
        <div class="col-4">
          <label for="qa-cost" class="form-label small fw-semibold mb-1">কেনা দাম (৳)</label>
          <input id="qa-cost" type="number" min="0" step="any" inputmode="decimal" class="form-control form-control-sm num" :class="{ 'input-dirty': store.numVal(store.qaForm.unitCost) !== 0, 'input-zero': store.isZeroValue(store.qaForm.unitCost) }" v-model.number="store.qaForm.unitCost" placeholder="0" required>
        </div>
        <div class="col-4">
          <label for="qa-min" class="form-label small fw-semibold mb-1">Min Qty</label>
          <input id="qa-min" type="number" min="0" step="1" inputmode="numeric" class="form-control form-control-sm num" :class="{ 'input-dirty': store.numVal(store.qaForm.minQty) !== 0, 'input-zero': store.isZeroValue(store.qaForm.minQty) }" v-model.number="store.qaForm.minQty" placeholder="0">
        </div>
      </div>
      <div class="row g-2 mb-3">
        <div class="col-5">
          <label for="qa-qty" class="form-label small fw-semibold mb-1">বর্তমান স্টক (Qty)</label>
          <input id="qa-qty" type="number" min="0" step="any" inputmode="decimal" class="form-control form-control-sm num" :class="{ 'input-dirty': store.numVal(store.qaForm.initialQty) !== 0, 'input-zero': store.isZeroValue(store.qaForm.initialQty) }" v-model.number="store.qaForm.initialQty" placeholder="0">
        </div>
        <div class="col-7">
          <label for="qa-note" class="form-label small fw-semibold mb-1">নোট (ঐচ্ছিক)</label>
          <input id="qa-note" type="text" class="form-control form-control-sm" :class="{ 'input-dirty': Boolean(store.qaForm.note) }" v-model.trim="store.qaForm.note" placeholder="যেমন: ৩৫৳ পিস রেট">
        </div>
      </div>
      <div class="d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.closeQuickAddModal">বাতিল</button>
        <button type="submit" class="btn btn-sm btn-primary fw-semibold" :disabled="store.saving.value">
          <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>যোগ করুন
        </button>
      </div>
    </form>
  </dialog>
</template>
