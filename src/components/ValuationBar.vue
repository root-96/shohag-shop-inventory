<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <section class="valuation-bar py-2 shadow-sm" aria-label="Live stock investment summary">
    <div class="container-lg">
      <div class="row g-2 align-items-center text-center text-md-start">
        <div class="col-6 col-md-3">
          <div class="valuation-label">মোট স্টক ইনভেস্ট (Invested)</div>
          <div class="valuation-value num">{{ store.fmtMoney(store.liveTotalInvested.value) }}</div>
        </div>
        <div class="col-6 col-md-3">
          <div class="valuation-label">আগের তুলনায় পরিবর্তন</div>
          <div class="valuation-value num">
            <span class="badge rounded-pill" :class="store.liveChangeAmount.value >= 0 ? 'profit-pill' : 'loss-pill'">
              {{ store.fmtSigned(store.liveChangeAmount.value) }}
            </span>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="valuation-label">স্টকে আইটেম / ইউনিট</div>
          <div class="valuation-value num">{{ store.liveItemsCounted.value }} / {{ store.liveTotalUnits.value }}</div>
        </div>
        <div class="col-6 col-md-3 text-md-end">
          <div v-if="store.cachedEditCount.value > 0" class="mb-1">
            <span class="badge rounded-pill cached-pill num">
              <i class="bi bi-floppy me-1" aria-hidden="true"></i>{{ store.cachedEditCount.value }} টি ক্যাশড এডিট
            </span>
          </div>
          <div v-else class="valuation-label">
            {{ store.isSavedDay.value ? 'সেভ করা হিসাব (' + store.formPeriodType.value + ')' : 'নতুন গণনা (New Count)' }}
          </div>
          <div class="small num text-white-50" v-if="store.liveLowStockCount.value > 0">
            <i class="bi bi-exclamation-triangle-fill text-warning me-1" aria-hidden="true"></i>লো-স্টক: {{ store.liveLowStockCount.value }} টি
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
