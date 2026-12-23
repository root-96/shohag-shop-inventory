<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <section role="tabpanel" aria-labelledby="tab-count">
    <!-- Date, Period & Action Bar -->
    <div class="ledger-card p-3 mb-3">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.shiftDate(-1)" aria-label="Previous day">
            <i class="bi bi-chevron-left" aria-hidden="true"></i>
          </button>
          <label class="date-picker-wrap mb-0" for="count-date">
            <span class="num fw-semibold">{{ store.fmtDate(store.selectedDate.value) }}</span>
            <i class="bi bi-calendar3 ms-2 text-secondary" aria-hidden="true"></i>
            <input
              id="count-date"
              type="date"
              aria-label="Stocktake date"
              v-model="store.selectedDate.value"
              @click="store.openDatePicker($event)"
            >
          </label>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.shiftDate(1)" aria-label="Next day" :disabled="store.isTodayDate.value">
            <i class="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
          <select
            aria-label="Count period type"
            class="form-select form-select-sm fw-semibold"
            :class="{ 'input-cached': store.isPeriodCached.value }"
            style="width: auto;"
            v-model="store.formPeriodType.value"
          >
            <option value="Weekly">Weekly (সাপ্তাহিক)</option>
            <option value="Monthly">Monthly (মাসিক)</option>
            <option value="Special">Special (বিশেষ)</option>
          </select>
          <span class="badge" :class="store.isSavedDay.value ? 'text-bg-primary' : 'text-bg-secondary'">
            {{ store.isSavedDay.value ? 'Saved' : 'Unsaved' }}
          </span>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-sm btn-outline-primary" @click="store.copyPreviousCount" :disabled="!store.latestPriorCountDate.value">
            <i class="bi bi-files me-1" aria-hidden="true"></i>আগের গণনা কপি
          </button>
          <button type="button" class="btn btn-sm btn-primary" @click="store.openQuickAddModal">
            <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>নতুন আইটেম
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger" @click="store.clearAllInputs" :disabled="store.activeCatalog.value.length === 0 && !store.cachedEditCount.value">
            <i class="bi bi-eraser me-1" aria-hidden="true"></i>সব মুছুন
          </button>
        </div>
      </div>
    </div>

    <!-- Amber Local Cache Banner -->
    <div v-if="store.cachedEditCount.value > 0" class="cached-banner p-2 px-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2 small">
      <div>
        <i class="bi bi-clock-history me-2" aria-hidden="true"></i>
        <strong>হলুদ/কমলা বক্সগুলো লোকাল ক্যাশ ডাটা</strong> — রিলোড হলেও নিরাপদ, কিন্তু Google Sheet-এ এখনো সেভ হয়নি ({{ store.cachedEditCount.value }} টি পরিবর্তন)।
      </div>
      <button type="button" class="btn btn-sm btn-warning fw-semibold" :disabled="store.saving.value" @click="store.saveCount">
        <i class="bi bi-cloud-arrow-up me-1" aria-hidden="true"></i>এখন সেভ করুন
      </button>
    </div>

    <!-- Empty Catalog Onboarding -->
    <div v-if="store.activeCatalog.value.length === 0" class="ledger-card p-4 text-center mb-3">
      <div class="mb-2 text-primary fs-2"><i class="bi bi-box-seam" aria-hidden="true"></i></div>
      <h2 class="h6 fw-bold mb-1">আপনার ক্যাটালগে এখনো কোনো আইটেম নেই</h2>
      <p class="small text-secondary mb-3">শুরু করতে একটি নতুন আইটেম ও ক্যাটাগরি যোগ করুন, তারপর সাপ্তাহিক বা মাসিক স্টক গণনা করুন।</p>
      <div class="d-flex justify-content-center gap-2 flex-wrap">
        <button type="button" class="btn btn-primary fw-semibold" @click="store.openQuickAddModal">
          <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>প্রথম আইটেম যোগ করুন
        </button>
        <button type="button" class="btn btn-outline-secondary" @click="store.activeTab.value = 'catalog'">
          ক্যাটালগ সেটআপ দেখুন
        </button>
      </div>
    </div>

    <!-- Search + Category & Status Filters -->
    <template v-else>
      <div class="ledger-card p-2 px-3 mb-3">
        <div class="row g-2 align-items-center">
          <div class="col-12 col-md-5">
            <div class="input-group input-group-sm">
              <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
              <label for="count-search" class="visually-hidden">Search items</label>
              <input id="count-search" type="search" class="form-control" v-model.trim="store.countSearch.value" placeholder="আইটেম খুঁজুন (নাম বা নোট)...">
            </div>
          </div>
          <div class="col-12 col-md-7">
            <div class="d-flex flex-wrap gap-1 justify-content-md-end">
              <button type="button" class="btn btn-sm" :class="store.countViewFilter.value === 'all' ? 'btn-primary' : 'btn-outline-secondary'" :aria-pressed="store.countViewFilter.value === 'all'" @click="store.countViewFilter.value = 'all'">
                সব ({{ store.activeCatalog.value.length }})
              </button>
              <button type="button" class="btn btn-sm" :class="store.countViewFilter.value === 'stocked' ? 'btn-primary' : 'btn-outline-secondary'" :aria-pressed="store.countViewFilter.value === 'stocked'" @click="store.countViewFilter.value = 'stocked'">
                স্টক &gt; 0 ({{ store.liveItemsCounted.value }})
              </button>
              <button type="button" class="btn btn-sm" :class="store.countViewFilter.value === 'low' ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="store.countViewFilter.value === 'low'" @click="store.countViewFilter.value = 'low'">
                লো-স্টক ({{ store.liveLowStockCount.value }})
              </button>
              <button v-if="store.cachedEditCount.value > 0" type="button" class="btn btn-sm" :class="store.countViewFilter.value === 'cached' ? 'btn-warning' : 'btn-outline-warning'" :aria-pressed="store.countViewFilter.value === 'cached'" @click="store.countViewFilter.value = 'cached'">
                ক্যাশড ({{ store.cachedItemEditCount.value }})
              </button>
            </div>
          </div>
        </div>

        <div class="cat-scroller mt-2 pt-2 border-top">
          <button type="button" class="btn btn-sm rounded-pill" :class="store.countCategoryFilter.value === 'ALL' ? 'btn-dark' : 'btn-outline-secondary'" :aria-pressed="store.countCategoryFilter.value === 'ALL'" @click="store.countCategoryFilter.value = 'ALL'">
            সব ক্যাটাগরি
          </button>
          <button
            type="button"
            class="btn btn-sm rounded-pill"
            v-for="cat in store.activeCategories.value"
            :key="cat"
            :class="store.countCategoryFilter.value === cat ? 'btn-dark' : 'btn-outline-secondary'"
            :aria-pressed="store.countCategoryFilter.value === cat"
            @click="store.countCategoryFilter.value = cat"
          >
            {{ cat }}
          </button>
        </div>
      </div>

      <div v-if="store.groupedCountItems.value.length === 0" class="ledger-card p-4 text-center text-secondary mb-3">
        এই ফিল্টারে কোনো আইটেম পাওয়া যায়নি।
      </div>

      <div class="ledger-card mb-3" v-for="group in store.groupedCountItems.value" :key="group.category">
        <div class="ledger-card-head d-flex justify-content-between align-items-center gap-2">
          <span>
            <i class="bi bi-layers me-2 text-primary" aria-hidden="true"></i>{{ group.category }}
            <span class="small text-secondary fw-normal ms-1">({{ group.items.length }})</span>
          </span>
          <span class="num fw-bold">{{ store.fmtMoney(group.subtotal) }}</span>
        </div>

        <div class="item-count-row" v-for="it in group.items" :key="it.itemId">
          <div class="item-meta">
            <div class="fw-semibold d-flex flex-wrap align-items-center gap-1">
              <span>{{ it.itemName }}</span>
              <span class="badge badge-subtle border small fw-normal">{{ it.unit }}</span>
              <span v-if="it.minQty > 0 && store.numVal(store.formQty[it.itemId]) <= it.minQty" class="badge badge-low-stock small">
                Low &le; {{ it.minQty }}
              </span>
            </div>
            <div class="small text-secondary" v-if="it.note || it.minQty > 0">
              <span v-if="it.note">{{ it.note }}</span>
              <span v-if="it.note && it.minQty > 0"> · </span>
              <span v-if="it.minQty > 0" class="num">Min: {{ it.minQty }}</span>
            </div>
          </div>

          <div class="item-controls">
            <div class="input-group input-group-sm flex-nowrap" style="width: auto;">
              <button type="button" class="btn btn-outline-secondary px-2" @click="store.stepQty(it.itemId, -1)" :aria-label="'Decrease ' + it.itemName">−</button>
              <input
                type="number"
                min="0"
                step="any"
                inputmode="decimal"
                class="form-control qty-input num"
                :class="{ 'input-cached': store.isQtyCached(it.itemId), 'input-zero': store.isZeroValue(store.formQty[it.itemId]) }"
                :aria-label="it.itemName + ' quantity'"
                :value="store.formQty[it.itemId]"
                @input="store.onQtyInput(it.itemId, $event.target.value)"
                placeholder="0"
              >
              <button type="button" class="btn btn-outline-secondary px-2" @click="store.stepQty(it.itemId, 1)" :aria-label="'Increase ' + it.itemName">+</button>
            </div>

            <span class="small text-secondary">×</span>

            <div class="input-group input-group-sm flex-nowrap" style="width: auto;">
              <span class="input-group-text px-2">{{ store.currency.value }}</span>
              <input
                type="number"
                min="0"
                step="any"
                inputmode="decimal"
                class="form-control cost-input num"
                :class="{ 'input-cached': store.isCostCached(it.itemId), 'input-zero': store.isZeroValue(store.formCost[it.itemId]) }"
                :aria-label="it.itemName + ' buying cost'"
                :value="store.formCost[it.itemId]"
                @input="store.onCostInput(it.itemId, $event.target.value)"
                placeholder="0"
              >
            </div>

            <span class="line-total-chip num" :class="store.lineTotal(it.itemId) > 0 ? 'text-primary' : 'text-secondary'">
              {{ store.fmtMoney(store.lineTotal(it.itemId)) }}
            </span>
          </div>
        </div>
      </div>
    </template>

    <!-- Notes & Catalog Cost Update Option -->
    <div class="ledger-card p-3 mb-3">
      <div class="row g-2 align-items-end">
        <div class="col-12 col-md-7">
          <label for="count-notes" class="form-label fw-semibold mb-1">নোট / মন্তব্য (Notes)</label>
          <input
            id="count-notes"
            type="text"
            class="form-control"
            :class="{ 'input-cached': store.isNotesCached.value }"
            v-model.trim="store.formNotes.value"
            placeholder="যেমন: নতুন চার্জার মাল উঠেছে বা সপ্তাহের হিসাব"
            enterkeyhint="done"
          >
        </div>
        <div class="col-12 col-md-5">
          <div class="form-check mb-md-2">
            <input id="sync-catalog-cost" type="checkbox" class="form-check-input" v-model="store.updateCatalogCosts.value">
            <label for="sync-catalog-cost" class="form-check-label small">
              পরিবর্তিত কেনা দাম ক্যাটালগেও আপডেট করুন
            </label>
          </div>
        </div>
      </div>
    </div>

    <!-- Desktop Save Row -->
    <div class="d-none d-md-flex justify-content-end gap-2">
      <button type="button" class="btn btn-primary btn-lg px-4 fw-semibold" :disabled="store.saving.value" @click="store.saveCount">
        <span v-if="store.saving.value" class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
        <i v-else class="bi bi-floppy me-2" aria-hidden="true"></i>
        {{ store.saving.value ? 'Saving...' : 'Save Stocktake' }}
      </button>
    </div>
  </section>
</template>
