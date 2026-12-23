import { computed, ref, watch } from 'vue'
import { copyTextToClipboard } from '../utils/browser.js'
import { fmtDate } from '../utils/date.js'
import { fmtMoney, fmtSigned } from '../utils/format.js'
import {
  buildCategoryBreakdown,
  buildWhatsAppSummary,
  findLowStockItems
} from '../utils/inventory.js'

export function createReportStore({
  db,
  shopName,
  currency,
  activeCatalog,
  activeTab,
  countViewFilter,
  countCategoryFilter,
  showToast
}) {
  const historyPeriodFilter = ref('ALL')
  const reportBreakdownDate = ref('')

  const sortedCountsDesc = computed(() => {
    const sorted = (db.counts || []).toSorted((a, b) => b.date.localeCompare(a.date))
    return sorted.map((curr, idx) => {
      const prev = sorted[idx + 1]
      const changeAmount = prev
        ? (Number(curr.totalInvested) || 0) - (Number(prev.totalInvested) || 0)
        : 0
      return { ...curr, changeAmount }
    })
  })

  watch(
    sortedCountsDesc,
    (rows) => {
      if (rows.length > 0 && (!reportBreakdownDate.value || !rows.some((r) => r.date === reportBreakdownDate.value))) {
        reportBreakdownDate.value = rows[0].date
      }
    },
    { immediate: true }
  )

  const filteredCounts = computed(() => {
    if (historyPeriodFilter.value === 'ALL') return sortedCountsDesc.value
    return sortedCountsDesc.value.filter((c) => c.periodType === historyPeriodFilter.value)
  })

  const latestLowStockItems = computed(() =>
    findLowStockItems(activeCatalog.value, db.details, sortedCountsDesc.value[0]?.date)
  )

  const summaryKpis = computed(() => {
    const money = (n) => fmtMoney(n, currency.value)
    const signed = (n) => fmtSigned(n, currency.value)
    const latest = sortedCountsDesc.value[0]
    if (!latest) {
      return [
        { label: 'সর্বশেষ স্টক ইনভেস্ট', val: money(0), cls: '', sub: 'কোনো গণনা নেই' },
        { label: 'আগের তুলনায় পরিবর্তন', val: signed(0), cls: '', sub: '' },
        { label: 'আইটেম / ইউনিট', val: '0 / 0', cls: '', sub: '' },
        { label: 'লো-স্টক আইটেম', val: '0', cls: '', sub: '' }
      ]
    }
    const prev = sortedCountsDesc.value[1]
    let pctStr = ''
    if (prev && prev.totalInvested > 0) {
      const pct = ((latest.changeAmount / prev.totalInvested) * 100).toFixed(1)
      pctStr = (latest.changeAmount >= 0 ? '+' : '') + pct + '% vs ' + fmtDate(prev.date)
    }
    return [
      { label: 'সর্বশেষ স্টক ইনভেস্ট', val: money(latest.totalInvested), cls: 'text-primary', sub: fmtDate(latest.date) + ' · ' + latest.periodType },
      { label: 'আগের তুলনায় পরিবর্তন', val: signed(latest.changeAmount), cls: latest.changeAmount >= 0 ? 'text-profit' : 'text-loss', sub: pctStr },
      { label: 'স্টকে আইটেম / ইউনিট', val: `${latest.itemsCounted} / ${latest.totalUnits}`, cls: '', sub: 'সক্রিয় ক্যাটালগ: ' + activeCatalog.value.length },
      { label: 'লো-স্টক আইটেম', val: String(latestLowStockItems.value.length), cls: latestLowStockItems.value.length > 0 ? 'text-loss' : 'text-profit', sub: latestLowStockItems.value.length > 0 ? 'রিস্টক প্রয়োজন' : 'সব ঠিক আছে' }
    ]
  })

  const categoryBreakdown = computed(() =>
    buildCategoryBreakdown(db.details, reportBreakdownDate.value || sortedCountsDesc.value[0]?.date || '')
  )

  function jumpToLowStock() {
    countViewFilter.value = 'low'
    countCategoryFilter.value = 'ALL'
    activeTab.value = 'count'
  }

  async function copyWhatsAppSummary() {
    const latest = sortedCountsDesc.value[0]
    if (!latest) return
    const msg = buildWhatsAppSummary({
      shopName: shopName.value,
      latest,
      categoryBreakdown: categoryBreakdown.value,
      lowStockCount: latestLowStockItems.value.length,
      fmtDate,
      fmtMoney: (n) => fmtMoney(n, currency.value),
      fmtSigned: (n) => fmtSigned(n, currency.value)
    })
    await copyTextToClipboard(msg)
    showToast('WhatsApp স্টক রিপোর্ট কপি হয়েছে!', 'success')
  }

  return {
    historyPeriodFilter,
    reportBreakdownDate,
    sortedCountsDesc,
    filteredCounts,
    summaryKpis,
    categoryBreakdown,
    latestLowStockItems,
    jumpToLowStock,
    copyWhatsAppSummary
  }
}
