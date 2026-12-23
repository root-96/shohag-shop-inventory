<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js'
import { useAppStore } from '../composables/useAppStore.js'

Chart.register(
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend
)

const store = useAppStore()
const trendCanvas = ref(null)
let trendChart = null

function renderTrendChart() {
  const el = trendCanvas.value
  if (!el) return
  const rows = store.sortedCountsDesc.value.toReversed()
  if (rows.length === 0) {
    if (trendChart) {
      trendChart.destroy()
      trendChart = null
    }
    return
  }

  const isDark = store.resolvedTheme.value === 'dark'
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)'
  const tickColor = isDark ? '#94A3B8' : '#475569'
  const lineColor = isDark ? '#60A5FA' : '#1D4ED8'
  const fillColor = isDark ? 'rgba(96, 165, 250, 0.18)' : 'rgba(29, 78, 216, 0.12)'

  const labels = rows.map((r) => store.fmtDate(r.date))
  const data = rows.map((r) => Number(r.totalInvested) || 0)

  if (trendChart && trendChart.canvas === el) {
    trendChart.data.labels = labels
    trendChart.data.datasets[0].data = data
    trendChart.data.datasets[0].borderColor = lineColor
    trendChart.data.datasets[0].backgroundColor = fillColor
    trendChart.options.scales.x.ticks.color = tickColor
    trendChart.options.scales.y.grid.color = gridColor
    trendChart.options.scales.y.ticks.color = tickColor
    trendChart.update()
    return
  }

  if (trendChart) {
    trendChart.destroy()
    trendChart = null
  }

  trendChart = new Chart(el, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'মোট স্টক ইনভেস্ট',
          data,
          borderColor: lineColor,
          backgroundColor: fillColor,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.25
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => store.fmtMoney(ctx.parsed.y)
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tickColor, maxRotation: 0, autoSkip: true }
        },
        y: {
          beginAtZero: false,
          grid: { color: gridColor },
          ticks: {
            color: tickColor,
            callback: (v) => store.fmtMoney(v)
          }
        }
      }
    }
  })
}

watch([() => store.sortedCountsDesc.value, () => store.resolvedTheme.value], () => renderTrendChart())

onMounted(() => renderTrendChart())
onBeforeUnmount(() => {
  if (trendChart) {
    trendChart.destroy()
    trendChart = null
  }
})
</script>

<template>
  <section role="tabpanel" aria-labelledby="tab-report">
    <!-- 4 KPI Cards -->
    <div class="row g-2 mb-3">
      <div class="col-6 col-md-3" v-for="kpi in store.summaryKpis.value" :key="kpi.label">
        <div class="ledger-card p-3 h-100">
          <div class="small text-secondary">{{ kpi.label }}</div>
          <div class="fs-5 fw-bold num mt-1" :class="kpi.cls">{{ kpi.val }}</div>
          <div class="small text-secondary mt-1" v-if="kpi.sub">{{ kpi.sub }}</div>
        </div>
      </div>
    </div>

    <!-- Investment Trend Chart (Chart.js, lazy-loaded chunk) -->
    <div class="ledger-card mb-3" v-if="store.sortedCountsDesc.value.length > 0">
      <div class="ledger-card-head d-flex justify-content-between align-items-center gap-2">
        <h2 class="h6 mb-0"><i class="bi bi-graph-up-arrow me-2 text-primary" aria-hidden="true"></i>ইনভেস্টমেন্ট ট্রেন্ড (Stock Investment Trend)</h2>
        <span class="small text-secondary num text-nowrap flex-shrink-0">{{ store.sortedCountsDesc.value.length }} টি গণনা</span>
      </div>
      <div class="p-3">
        <div class="chart-box">
          <canvas ref="trendCanvas" aria-label="Stock investment trend chart"></canvas>
        </div>
      </div>
    </div>

    <!-- Category Investment Breakdown -->
    <div class="ledger-card mb-3">
      <div class="ledger-card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 class="h6 mb-0"><i class="bi bi-pie-chart me-2 text-primary" aria-hidden="true"></i>ক্যাটাগরি অনুযায়ী ইনভেস্ট (Category Breakdown)</h2>
        <select
          aria-label="Select count date for breakdown"
          class="form-select form-select-sm"
          style="width: auto;"
          v-model="store.reportBreakdownDate.value"
          v-if="store.db.counts.length > 0"
        >
          <option v-for="c in store.sortedCountsDesc.value" :key="c.date" :value="c.date">
            {{ store.fmtDate(c.date) }} ({{ c.periodType }})
          </option>
        </select>
      </div>
      <div class="p-3">
        <div v-if="store.categoryBreakdown.value.length === 0" class="text-center text-secondary small py-2">
          এখনো কোনো স্টক গণনা সেভ করা হয়নি।
        </div>
        <div v-else class="d-flex flex-column gap-3">
          <div v-for="row in store.categoryBreakdown.value" :key="row.category">
            <div class="d-flex justify-content-between align-items-baseline small mb-1 gap-2">
              <span class="fw-semibold min-w-0">{{ row.category }} <span class="text-secondary fw-normal num">({{ row.items }} items · {{ row.units }} units)</span></span>
              <span class="num fw-bold text-nowrap flex-shrink-0">{{ store.fmtMoney(row.invested) }} <span class="text-secondary fw-normal">({{ row.pct }}%)</span></span>
            </div>
            <div class="cat-bar-track" role="progressbar" :aria-label="row.category + ' investment share'" :aria-valuenow="row.pct" aria-valuemin="0" aria-valuemax="100">
              <div class="cat-bar-fill" :style="{ width: row.pct + '%' }"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Low-Stock Alerts -->
    <div class="ledger-card mb-3" v-if="store.latestLowStockItems.value.length > 0">
      <div class="ledger-card-head d-flex justify-content-between align-items-center">
        <h2 class="h6 mb-0 text-danger"><i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>লো-স্টক সতর্কতা ({{ store.latestLowStockItems.value.length }})</h2>
        <button type="button" class="btn btn-sm btn-outline-primary" @click="store.jumpToLowStock">গণনায় দেখুন</button>
      </div>
      <div class="p-2 px-3">
        <div class="d-flex justify-content-between align-items-center gap-2 py-2 border-bottom small" v-for="it in store.latestLowStockItems.value" :key="it.itemId">
          <div class="min-w-0">
            <span class="fw-semibold">{{ it.itemName }}</span>
            <span class="text-secondary ms-1">({{ it.category }})</span>
          </div>
          <div class="num d-inline-flex flex-wrap justify-content-end align-items-center gap-1 flex-shrink-0">
            <span class="badge badge-low-stock text-nowrap">আছে: {{ it.qty }} {{ it.unit }}</span>
            <span class="text-secondary text-nowrap">Min: {{ it.minQty }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Weekly / Monthly History Table / Cards -->
    <div class="ledger-card">
      <div class="ledger-card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 id="history-table-title" class="h6 mb-0"><i class="bi bi-calendar-week me-2" aria-hidden="true"></i>স্টক গণনার ইতিহাস (History)</h2>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <select aria-label="Filter history by period" class="form-select form-select-sm" style="width: auto;" v-model="store.historyPeriodFilter.value">
            <option value="ALL">সব সময়কাল</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
            <option value="Special">Special</option>
          </select>
          <button type="button" class="btn btn-sm btn-outline-success" @click="store.copyWhatsAppSummary" :disabled="store.filteredCounts.value.length === 0">
            <i class="bi bi-whatsapp me-1" aria-hidden="true"></i>কপি রিপোর্ট
          </button>
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary d-md-none"
            @click="store.toggleMobileTableView"
            :aria-pressed="store.mobileTableView.value === 'table'"
            :aria-label="store.mobileTableView.value === 'cards' ? 'Switch to table view' : 'Switch to card view'"
          >
            <i class="bi me-1" :class="store.mobileTableView.value === 'cards' ? 'bi-table' : 'bi-list-ul'" aria-hidden="true"></i>
            {{ store.mobileTableView.value === 'cards' ? 'Table' : 'Cards' }}
          </button>
        </div>
      </div>
      <div class="table-wrap" :class="{ 'mobile-cards': store.mobileTableView.value === 'cards' }" tabindex="0" role="region" aria-labelledby="history-table-title">
        <table class="table table-hover align-middle mb-0 small">
          <caption class="visually-hidden">Weekly and monthly stocktake history</caption>
          <thead>
            <tr>
              <th scope="col">তারিখ</th>
              <th scope="col">ধরন</th>
              <th scope="col" class="text-end">আইটেম</th>
              <th scope="col" class="text-end">মোট ইউনিট</th>
              <th scope="col" class="text-end">মোট ইনভেস্ট</th>
              <th scope="col" class="text-end">পরিবর্তন</th>
              <th scope="col" class="text-end">লো-স্টক</th>
              <th scope="col">নোট</th>
              <th scope="col"><span class="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in store.filteredCounts.value" :key="row.date">
              <th scope="row" class="num fw-semibold">
                <button type="button" class="btn btn-link btn-sm p-0 num fw-semibold text-decoration-none" @click="store.openDate(row.date)">{{ store.fmtDate(row.date) }}</button>
              </th>
              <td data-label="ধরন">
                <span class="badge" :class="store.periodBadgeClass(row.periodType)">{{ row.periodType }}</span>
              </td>
              <td data-label="আইটেম" class="text-end num">{{ row.itemsCounted }}</td>
              <td data-label="মোট ইউনিট" class="text-end num">{{ row.totalUnits }}</td>
              <td data-label="মোট ইনভেস্ট" class="text-end num fw-bold">{{ store.fmtMoney(row.totalInvested) }}</td>
              <td data-label="পরিবর্তন" class="text-end num fw-semibold" :class="row.changeAmount >= 0 ? 'text-profit' : 'text-loss'">{{ store.fmtSigned(row.changeAmount) }}</td>
              <td data-label="লো-স্টক" class="text-end num">
                <span v-if="row.lowStockCount > 0" class="badge badge-low-stock">{{ row.lowStockCount }}</span>
                <span v-else class="text-secondary">0</span>
              </td>
              <td data-label="নোট" class="text-secondary">{{ row.notes || '—' }}</td>
              <td data-label="অ্যাকশন" class="text-end">
                <button type="button" class="btn btn-sm btn-link text-danger p-0 icon-action-btn" @click="store.deleteCount(row.date)" :aria-label="'Delete stocktake for ' + store.fmtDate(row.date)">
                  <i class="bi bi-trash" aria-hidden="true"></i>
                </button>
              </td>
            </tr>
            <tr v-if="store.filteredCounts.value.length === 0">
              <td colspan="9" class="text-center text-secondary py-4">কোনো স্টক গণনা পাওয়া যায়নি।</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
