<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <section role="tabpanel" aria-labelledby="tab-catalog">
    <!-- Add New Catalog Item -->
    <div class="ledger-card p-3 mb-3">
      <h2 class="h6 fw-bold mb-2"><i class="bi bi-plus-circle me-2 text-primary" aria-hidden="true"></i>ক্যাটালগে নতুন আইটেম যোগ করুন</h2>
      <form class="row g-2 align-items-end" @submit.prevent="store.addCatalogItem">
        <div class="col-12 col-sm-6 col-md-3">
          <label for="cat-new-cat" class="form-label small mb-1">ক্যাটাগরি</label>
          <select v-if="!store.newItemUseCustomCat.value && store.allCategories.value.length > 0" id="cat-new-cat" class="form-select form-select-sm" v-model="store.newItem.category" @change="store.onNewItemCatChange">
            <option v-for="c in store.allCategories.value" :key="c" :value="c">{{ c }}</option>
            <option value="__NEW__">+ নতুন ক্যাটাগরি লিখুন...</option>
          </select>
          <div v-else class="input-group input-group-sm">
            <input id="cat-new-cat" type="text" class="form-control" :class="{ 'input-dirty': Boolean(store.newItem.customCategory) }" v-model.trim="store.newItem.customCategory" placeholder="যেমন: Charger / Cable" required>
            <button v-if="store.allCategories.value.length > 0" type="button" class="btn btn-outline-secondary" @click="store.newItemUseCustomCat.value = false" title="তালিকা থেকে নিন">✕</button>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-md-3">
          <label for="cat-new-name" class="form-label small mb-1">আইটেমের নাম</label>
          <input id="cat-new-name" type="text" class="form-control form-control-sm" :class="{ 'input-dirty': Boolean(store.newItem.itemName) }" v-model.trim="store.newItem.itemName" placeholder="যেমন: Type-C Fast Charger 20W" required>
        </div>
        <div class="col-4 col-md-1">
          <label for="cat-new-unit" class="form-label small mb-1">ইউনিট</label>
          <select id="cat-new-unit" class="form-select form-select-sm" :class="{ 'input-dirty': store.newItem.unit !== 'pcs' }" v-model="store.newItem.unit">
            <option v-for="u in store.unitOptions" :key="u" :value="u">{{ u }}</option>
          </select>
        </div>
        <div class="col-4 col-md-2">
          <label for="cat-new-cost" class="form-label small mb-1">কেনা দাম (৳)</label>
          <input id="cat-new-cost" type="number" min="0" step="any" inputmode="decimal" class="form-control form-control-sm num" :class="{ 'input-dirty': store.numVal(store.newItem.unitCost) !== 0, 'input-zero': store.isZeroValue(store.newItem.unitCost) }" v-model.number="store.newItem.unitCost" placeholder="0" required>
        </div>
        <div class="col-4 col-md-1">
          <label for="cat-new-min" class="form-label small mb-1">Min Qty</label>
          <input id="cat-new-min" type="number" min="0" step="1" inputmode="numeric" class="form-control form-control-sm num" :class="{ 'input-dirty': store.numVal(store.newItem.minQty) !== 0, 'input-zero': store.isZeroValue(store.newItem.minQty) }" v-model.number="store.newItem.minQty" placeholder="0">
        </div>
        <div class="col-12 col-md-2">
          <button type="submit" class="btn btn-sm btn-primary w-100 fw-semibold" :disabled="store.saving.value">
            <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>যোগ করুন
          </button>
        </div>
      </form>
    </div>

    <!-- Category Manager -->
    <div class="ledger-card p-3 mb-3">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h2 class="h6 fw-bold mb-0"><i class="bi bi-tags me-2 text-primary" aria-hidden="true"></i>ক্যাটাগরি ম্যানেজার ({{ store.allCategories.value.length }})</h2>
        <form class="d-flex gap-2" @submit.prevent="store.addCategoryOnly">
          <label for="new-cat-only" class="visually-hidden">New category name</label>
          <input id="new-cat-only" type="text" class="form-control form-control-sm" :class="{ 'input-dirty': Boolean(store.newCategoryName.value) }" style="width: 180px;" v-model.trim="store.newCategoryName.value" placeholder="নতুন ক্যাটাগরি নাম">
          <button type="submit" class="btn btn-sm btn-outline-primary text-nowrap">যোগ করুন</button>
        </form>
      </div>
      <div v-if="store.allCategories.value.length === 0" class="small text-secondary">
        কোনো ক্যাটাগরি নেই — উপরে থেকে যোগ করুন।
      </div>
      <div v-else class="d-flex flex-wrap gap-2">
        <span class="badge badge-subtle border py-1 px-2 d-inline-flex align-items-center gap-1" v-for="c in store.allCategories.value" :key="c">
          <span>{{ c }} <span class="text-secondary num">({{ store.countItemsInCat(c) }})</span></span>
          <button v-if="store.countItemsInCat(c) === 0" type="button" class="btn-close icon-action-btn" style="font-size: 0.65rem;" @click="store.removeEmptyCategory(c)" :aria-label="'Remove ' + c"></button>
        </span>
      </div>
    </div>

    <!-- Catalog Item List -->
    <div class="ledger-card mb-3">
      <div class="ledger-card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <h2 class="h6 mb-0"><i class="bi bi-sliders me-2" aria-hidden="true"></i>আইটেম ক্যাটালগ ({{ store.db.catalog.length }})</h2>
          <span v-if="store.catalogDirty.value" class="badge text-bg-warning">অসংরক্ষিত</span>
        </div>
        <button type="button" class="btn btn-sm fw-semibold" :class="store.catalogDirty.value ? 'btn-warning' : 'btn-primary'" :disabled="store.saving.value" @click="store.saveCatalog">
          <i class="bi bi-floppy me-1" aria-hidden="true"></i>Save Catalog
        </button>
      </div>

      <div class="p-2 px-3 border-bottom d-flex flex-wrap gap-2 align-items-center">
        <div class="input-group input-group-sm" style="max-width: 250px;">
          <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
          <label for="catalog-search" class="visually-hidden">Search catalog</label>
          <input id="catalog-search" type="search" class="form-control" v-model.trim="store.catalogSearch.value" placeholder="খুঁজুন...">
        </div>
        <select aria-label="Filter catalog category" class="form-select form-select-sm" style="width: auto;" v-model="store.catalogCatFilter.value">
          <option value="ALL">সব ক্যাটাগরি</option>
          <option v-for="c in store.allCategories.value" :key="c" :value="c">{{ c }}</option>
        </select>
        <button type="button" class="btn btn-sm" :class="store.catalogActiveOnly.value ? 'btn-dark' : 'btn-outline-secondary'" :aria-pressed="store.catalogActiveOnly.value" @click="store.catalogActiveOnly.value = !store.catalogActiveOnly.value">
          শুধু সক্রিয় ({{ store.activeCatalog.value.length }})
        </button>
      </div>

      <div class="p-2 px-3 border-bottom" v-for="it in store.filteredCatalog.value" :key="it.itemId">
        <div class="row g-2 align-items-center">
          <div class="col-12 col-md-3">
            <input type="text" class="form-control form-control-sm fw-semibold" :class="{ 'input-dirty': store.isCatalogFieldDirty(it, 'itemName') }" v-model.trim="it.itemName" @input="store.markCatalogDirty" :aria-label="'Item name for ' + (it.itemName || it.itemId)">
          </div>
          <div class="col-6 col-md-2">
            <select class="form-select form-select-sm" :class="{ 'input-dirty': store.isCatalogFieldDirty(it, 'category') }" v-model="it.category" @change="store.markCatalogDirty" :aria-label="'Category for ' + (it.itemName || it.itemId)">
              <option v-for="c in store.allCategories.value" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div class="col-6 col-md-1">
            <select class="form-select form-select-sm" :class="{ 'input-dirty': store.isCatalogFieldDirty(it, 'unit') }" v-model="it.unit" @change="store.markCatalogDirty" :aria-label="'Unit for ' + (it.itemName || it.itemId)">
              <option v-for="u in store.unitOptions" :key="u" :value="u">{{ u }}</option>
            </select>
          </div>
          <div class="col-6 col-md-2">
            <div class="input-group input-group-sm">
              <span class="input-group-text">{{ store.currency.value }}</span>
              <input type="number" min="0" step="any" class="form-control num" :class="{ 'input-dirty': store.isCatalogFieldDirty(it, 'unitCost'), 'input-zero': store.isZeroValue(it.unitCost) }" v-model.number="it.unitCost" @input="store.markCatalogDirty" :aria-label="'Default unit cost for ' + (it.itemName || it.itemId)">
            </div>
          </div>
          <div class="col-6 col-md-1">
            <input type="number" min="0" step="1" class="form-control form-control-sm num" :class="{ 'input-dirty': store.isCatalogFieldDirty(it, 'minQty'), 'input-zero': store.isZeroValue(it.minQty) }" v-model.number="it.minQty" @input="store.markCatalogDirty" placeholder="Min" title="Low stock threshold" :aria-label="'Minimum stock threshold for ' + (it.itemName || it.itemId)">
          </div>
          <div class="col-8 col-md-2">
            <input type="text" class="form-control form-control-sm" :class="{ 'input-dirty': store.isCatalogFieldDirty(it, 'note') }" v-model.trim="it.note" @input="store.markCatalogDirty" placeholder="নোট" :aria-label="'Note for ' + (it.itemName || it.itemId)">
          </div>
          <div class="col-4 col-md-1 d-flex align-items-center justify-content-end gap-2">
            <div class="form-check form-switch mb-0">
              <input type="checkbox" class="form-check-input" :class="{ 'input-dirty': store.isCatalogFieldDirty(it, 'active') }" v-model="it.active" @change="store.markCatalogDirty" :aria-label="'Toggle ' + (it.itemName || it.itemId)">
            </div>
            <button type="button" class="btn btn-sm btn-link text-danger p-0 icon-action-btn" @click="store.markCatalogItemDeleted(it)" :aria-label="'Remove ' + (it.itemName || it.itemId)">
              <i class="bi bi-trash" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>
      <div v-if="store.filteredCatalog.value.length === 0" class="p-4 text-center text-secondary small">
        ক্যাটালগে কোনো আইটেম পাওয়া যায়নি।
      </div>
    </div>

    <!-- Theme & Daily PIN Cards -->
    <div class="row g-3">
      <div class="col-12 col-md-6">
        <div class="ledger-card p-3 h-100">
          <h2 class="h6 fw-bold mb-2"><i class="bi bi-circle-half me-2" aria-hidden="true"></i>থিম সেটিংস (Appearance)</h2>
          <p class="small text-secondary mb-2">ডিফল্টভাবে ফোনের System থিম অনুসরণ করে। চাইলে ম্যানুয়ালি Light বা Dark সেট করতে পারেন।</p>
          <div class="btn-group w-100" role="group" aria-label="Theme preference">
            <button type="button" class="btn btn-sm" :class="store.themePref.value === 'system' ? 'btn-primary' : 'btn-outline-secondary'" @click="store.setTheme('system')">
              System ({{ store.systemTheme.value === 'dark' ? 'Dark' : 'Light' }})
            </button>
            <button type="button" class="btn btn-sm" :class="store.themePref.value === 'light' ? 'btn-primary' : 'btn-outline-secondary'" @click="store.setTheme('light')">
              <i class="bi bi-sun-fill me-1" aria-hidden="true"></i>Light
            </button>
            <button type="button" class="btn btn-sm" :class="store.themePref.value === 'dark' ? 'btn-primary' : 'btn-outline-secondary'" @click="store.setTheme('dark')">
              <i class="bi bi-moon-fill me-1" aria-hidden="true"></i>Dark
            </button>
          </div>
        </div>
      </div>

      <div class="col-12 col-md-6">
        <div class="ledger-card p-3 h-100">
          <h2 class="h6 fw-bold mb-2"><i class="bi bi-key me-2" aria-hidden="true"></i>দৈনিক পিন পরিবর্তন (Change Daily PIN)</h2>
          <p class="small text-secondary mb-2">নিরাপত্তার জন্য যেকোনো সময় নতুন পিন সেট করতে পারেন (নতুন পিন Google Sheet-এ সেভ হবে)।</p>
          <form class="row g-2 align-items-end" @submit.prevent="store.updateAppPin">
            <div class="col-8">
              <label for="new-pin-input" class="visually-hidden">New Daily PIN</label>
              <input id="new-pin-input" type="password" inputmode="numeric" minlength="4" maxlength="8" autocomplete="new-password" class="form-control form-control-sm num" :class="{ 'input-dirty': Boolean(store.newPin.value) }" v-model.trim="store.newPin.value" placeholder="নতুন পিন (৪-৮ সংখ্যা)" required>
            </div>
            <div class="col-4">
              <button type="submit" class="btn btn-sm btn-outline-primary w-100 fw-semibold" :disabled="store.saving.value">আপডেট</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>
