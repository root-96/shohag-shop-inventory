import { computed, nextTick, reactive, ref, watch } from 'vue'
import { STORAGE_KEYS } from '../utils/constants.js'
import { addDaysIso, fmtDate, nowDateTimeStr, todayIso } from '../utils/date.js'
import { clone, lineTotalCalc, numVal } from '../utils/format.js'
import {
  applyDraftOverlay,
  buildCountItemsPayload,
  computeDraftCounts,
  computeLiveTotals,
  groupCountItems,
  recomputeLocalCounts
} from '../utils/inventory.js'
import { safeReadJson, safeWriteJson } from '../utils/storage.js'

export function createCountStore({
  today,
  db,
  isRemoteMode,
  saving,
  activeTab,
  activeCatalog,
  callBackend,
  applyServerData,
  persistLocalDb,
  showToast,
  showDialog
}) {
  const selectedDate = ref(today.value || todayIso())
  const countDrafts = ref(safeReadJson(STORAGE_KEYS.COUNT_DRAFT, {}))

  const formQty = reactive({})
  const formCost = reactive({})
  const formPeriodType = ref('Weekly')
  const formNotes = ref('')
  const updateCatalogCosts = ref(true)

  const savedBaseline = reactive({
    periodType: 'Weekly',
    notes: '',
    qtys: {},
    costs: {}
  })

  const countSearch = ref('')
  const countCategoryFilter = ref('ALL')
  const countViewFilter = ref('all')

  const isTodayDate = computed(() => selectedDate.value >= today.value)

  function currentDraft() {
    const all = countDrafts.value || {}
    return all[selectedDate.value] || null
  }

  function ensureDraftForDate(date) {
    const all = clone(countDrafts.value || {})
    if (!all[date]) {
      all[date] = { qtys: {}, costs: {}, updatedAt: new Date().toISOString() }
    }
    if (!all[date].qtys) all[date].qtys = {}
    if (!all[date].costs) all[date].costs = {}
    return all
  }

  function pruneAndSaveDraft(all, date) {
    const d = all[date]
    if (d) {
      const hasQtys = d.qtys && Object.keys(d.qtys).length > 0
      const hasCosts = d.costs && Object.keys(d.costs).length > 0
      const hasPeriod = d.periodType !== undefined
      const hasNotes = d.notes !== undefined
      if (!hasQtys && !hasCosts && !hasPeriod && !hasNotes) {
        delete all[date]
      } else {
        d.updatedAt = new Date().toISOString()
      }
    }
    countDrafts.value = all
    safeWriteJson(STORAGE_KEYS.COUNT_DRAFT, all)
  }

  function clearDraftForDate(date) {
    const all = clone(countDrafts.value || {})
    if (all[date]) {
      delete all[date]
      countDrafts.value = all
      safeWriteJson(STORAGE_KEYS.COUNT_DRAFT, all)
    }
  }

  function clearAllDrafts() {
    countDrafts.value = {}
    safeWriteJson(STORAGE_KEYS.COUNT_DRAFT, {})
  }

  function isQtyCached(itemId) {
    const d = currentDraft()
    return Boolean(d && d.qtys && Object.prototype.hasOwnProperty.call(d.qtys, itemId))
  }

  function isCostCached(itemId) {
    const d = currentDraft()
    return Boolean(d && d.costs && Object.prototype.hasOwnProperty.call(d.costs, itemId))
  }

  const isPeriodCached = computed(() => {
    const d = currentDraft()
    return Boolean(d && d.periodType !== undefined)
  })

  const isNotesCached = computed(() => {
    const d = currentDraft()
    return Boolean(d && d.notes !== undefined)
  })

  const draftCounts = computed(() => computeDraftCounts(currentDraft()))
  const cachedItemEditCount = computed(() => draftCounts.value.itemEditCount)
  const cachedEditCount = computed(() => draftCounts.value.totalEditCount)

  function onQtyInput(itemId, raw) {
    const val = raw === '' ? 0 : Math.max(0, Number(raw))
    const clean = Number.isFinite(val) ? val : 0
    formQty[itemId] = raw === '' ? '' : clean

    const date = selectedDate.value
    const all = ensureDraftForDate(date)
    if (clean === numVal(savedBaseline.qtys[itemId])) {
      delete all[date].qtys[itemId]
    } else {
      all[date].qtys[itemId] = clean
    }
    pruneAndSaveDraft(all, date)
  }

  function onCostInput(itemId, raw) {
    const val = raw === '' ? 0 : Math.max(0, Number(raw))
    const clean = Number.isFinite(val) ? val : 0
    formCost[itemId] = raw === '' ? '' : clean

    const date = selectedDate.value
    const all = ensureDraftForDate(date)
    if (clean === numVal(savedBaseline.costs[itemId])) {
      delete all[date].costs[itemId]
    } else {
      all[date].costs[itemId] = clean
    }
    pruneAndSaveDraft(all, date)
  }

  function stepQty(itemId, delta) {
    const next = Math.max(0, numVal(formQty[itemId]) + delta)
    onQtyInput(itemId, String(next))
  }

  let loadingForm = false
  watch(formPeriodType, (val) => {
    if (loadingForm) return
    const date = selectedDate.value
    const all = ensureDraftForDate(date)
    if (val === savedBaseline.periodType) delete all[date].periodType
    else all[date].periodType = val
    pruneAndSaveDraft(all, date)
  })

  watch(formNotes, (val) => {
    if (loadingForm) return
    const date = selectedDate.value
    const all = ensureDraftForDate(date)
    if ((val || '') === (savedBaseline.notes || '')) delete all[date].notes
    else all[date].notes = val || ''
    pruneAndSaveDraft(all, date)
  })

  function lineTotal(itemId) {
    return lineTotalCalc(formQty[itemId], formCost[itemId])
  }

  const liveTotals = computed(() => computeLiveTotals(activeCatalog.value, formQty, formCost))
  const liveItemsCounted = computed(() => liveTotals.value.itemsCounted)
  const liveTotalUnits = computed(() => liveTotals.value.totalUnits)
  const liveTotalInvested = computed(() => liveTotals.value.totalInvested)
  const liveLowStockCount = computed(() => liveTotals.value.lowStockCount)

  const isSavedDay = computed(() => (db.counts || []).some((c) => c.date === selectedDate.value))

  const latestPriorCount = computed(() => {
    const sorted = (db.counts || []).toSorted((a, b) => b.date.localeCompare(a.date))
    return sorted.find((c) => c.date < selectedDate.value) || null
  })

  const latestPriorCountDate = computed(() => {
    if (latestPriorCount.value) return latestPriorCount.value.date
    const sorted = (db.counts || []).toSorted((a, b) => b.date.localeCompare(a.date))
    const other = sorted.find((c) => c.date !== selectedDate.value)
    return other ? other.date : ''
  })

  const liveChangeAmount = computed(() => {
    if (!latestPriorCount.value) return 0
    return liveTotalInvested.value - Number(latestPriorCount.value.totalInvested || 0)
  })

  const groupedCountItems = computed(() =>
    groupCountItems(activeCatalog.value, formQty, formCost, {
      query: countSearch.value,
      category: countCategoryFilter.value,
      view: countViewFilter.value,
      isItemCached: (id) => isQtyCached(id) || isCostCached(id)
    })
  )

  function loadDateIntoForm(date) {
    loadingForm = true
    const countRow = (db.counts || []).find((c) => c.date === date)
    const dayDetails = (db.details || []).filter((d) => d.date === date)
    const detMap = new Map(dayDetails.map((d) => [d.itemId, d]))

    savedBaseline.periodType = countRow?.periodType || 'Weekly'
    savedBaseline.notes = countRow?.notes || ''
    savedBaseline.qtys = {}
    savedBaseline.costs = {}

    for (const k of Object.keys(formQty)) delete formQty[k]
    for (const k of Object.keys(formCost)) delete formCost[k]

    for (const it of db.catalog || []) {
      const det = detMap.get(it.itemId)
      savedBaseline.qtys[it.itemId] = det ? numVal(det.qty) : 0
      savedBaseline.costs[it.itemId] = det ? numVal(det.unitCost) : numVal(it.unitCost)
    }

    const merged = applyDraftOverlay(savedBaseline, (countDrafts.value || {})[date])
    Object.assign(formQty, merged.qtys)
    Object.assign(formCost, merged.costs)
    formPeriodType.value = merged.periodType
    formNotes.value = merged.notes
    nextTick(() => {
      loadingForm = false
    })
  }

  watch(selectedDate, (d) => loadDateIntoForm(d))

  function shiftDate(delta) {
    const next = addDaysIso(selectedDate.value, delta)
    selectedDate.value = next > today.value ? today.value : next
  }

  function openDate(date) {
    selectedDate.value = date
    activeTab.value = 'count'
  }

  function copyPreviousCount() {
    const prevDate = latestPriorCountDate.value
    if (!prevDate) {
      showToast('আগের কোনো সংরক্ষিত গণনা নেই', 'warning')
      return
    }
    const prevDetails = (db.details || []).filter((d) => d.date === prevDate)
    const detMap = new Map(prevDetails.map((d) => [d.itemId, d]))
    const date = selectedDate.value
    const all = ensureDraftForDate(date)

    let copiedCount = 0
    for (const it of activeCatalog.value) {
      const prev = detMap.get(it.itemId)
      const nextQty = prev ? numVal(prev.qty) : 0
      const nextCost = prev ? numVal(prev.unitCost) : numVal(it.unitCost)
      formQty[it.itemId] = nextQty
      formCost[it.itemId] = nextCost
      if (nextQty !== numVal(savedBaseline.qtys[it.itemId])) all[date].qtys[it.itemId] = nextQty
      else delete all[date].qtys[it.itemId]
      if (nextCost !== numVal(savedBaseline.costs[it.itemId])) all[date].costs[it.itemId] = nextCost
      else delete all[date].costs[it.itemId]
      if (nextQty > 0) copiedCount += 1
    }
    pruneAndSaveDraft(all, date)
    showToast(`${fmtDate(prevDate)}-এর ${copiedCount} টি আইটেম কপি হয়েছে (সেভ বাকি)`, 'info')
  }

  async function clearAllInputs() {
    const ok = await showDialog({
      title: 'সব ইনপুট মুছুন',
      message: `${fmtDate(selectedDate.value)} তারিখের সব ইনপুট ০ করে লোকাল ক্যাশ মুছে ফেলতে চান? (Google Sheet-এ আগে সেভ করা ডাটা ডিলিট হবে না, শুধু ফর্ম ও ক্যাশ পরিষ্কার হবে।)`,
      confirmText: 'হ্যাঁ, সব মুছুন',
      cancelText: 'না',
      danger: true
    })
    if (!ok) return

    loadingForm = true
    for (const it of db.catalog || []) {
      formQty[it.itemId] = 0
      formCost[it.itemId] = numVal(it.unitCost)
    }
    formNotes.value = ''
    formPeriodType.value = savedBaseline.periodType || 'Weekly'
    clearDraftForDate(selectedDate.value)
    nextTick(() => {
      loadingForm = false
    })
    showToast('সব ইনপুট ও লোকাল ক্যাশ মুছে ফেলা হয়েছে', 'info')
  }

  async function saveCount() {
    if (activeCatalog.value.length === 0) {
      showToast('আগে ক্যাটালগে অন্তত ১টি আইটেম যোগ করুন', 'warning')
      return
    }
    const date = selectedDate.value
    const existingDateDetails = (db.details || []).filter((d) => d.date === date)
    const itemsPayload = buildCountItemsPayload(
      activeCatalog.value,
      db.catalog,
      existingDateDetails,
      formQty,
      formCost
    )

    const payload = {
      date,
      periodType: formPeriodType.value,
      notes: formNotes.value,
      lowStockCount: liveLowStockCount.value,
      updateCatalogCosts: Boolean(updateCatalogCosts.value),
      items: itemsPayload
    }

    if (isRemoteMode.value) {
      saving.value = true
      try {
        const data = await callBackend('saveCount', payload)
        clearDraftForDate(date)
        applyServerData(data)
        showToast('স্টক গণনা Google Sheet-এ সেভ হয়েছে!', 'success')
      } catch (err) {
        showToast(err.message || 'সেভ করা যায়নি (ডাটা ক্যাশে আছে)', 'error')
      } finally {
        saving.value = false
      }
      return
    }

    db.details = (db.details || []).filter((d) => d.date !== date)
    for (const it of itemsPayload) {
      if (it.qty > 0) {
        db.details.push({
          entryId: `${date}_${it.itemId}`,
          date,
          category: it.category,
          itemId: it.itemId,
          itemName: it.itemName,
          unit: it.unit,
          qty: it.qty,
          unitCost: it.unitCost,
          lineTotal: lineTotalCalc(it.qty, it.unitCost)
        })
      }
      if (payload.updateCatalogCosts) {
        const catItem = (db.catalog || []).find((c) => c.itemId === it.itemId)
        if (catItem && catItem.unitCost !== it.unitCost) catItem.unitCost = it.unitCost
      }
    }
    const idx = (db.counts || []).findIndex((c) => c.date === date)
    const rowObj = {
      date,
      periodType: payload.periodType,
      itemsCounted: liveItemsCounted.value,
      totalUnits: liveTotalUnits.value,
      totalInvested: liveTotalInvested.value,
      changeAmount: 0,
      lowStockCount: payload.lowStockCount,
      notes: payload.notes,
      updatedAt: nowDateTimeStr()
    }
    if (idx >= 0) db.counts[idx] = rowObj
    else db.counts.push(rowObj)
    db.counts = recomputeLocalCounts(db.counts, db.details)
    clearDraftForDate(date)
    persistLocalDb()
    loadDateIntoForm(date)
    showToast('স্টক গণনা সেভ হয়েছে (Local Demo)', 'success')
  }

  async function deleteCount(date) {
    const ok = await showDialog({
      title: 'স্টক গণনা ডিলিট করুন',
      message: `${fmtDate(date)} তারিখের সম্পূর্ণ স্টক গণনা মুছে ফেলতে চান?`,
      confirmText: 'ডিলিট করুন',
      cancelText: 'বাতিল',
      danger: true
    })
    if (!ok) return

    if (isRemoteMode.value) {
      saving.value = true
      try {
        const data = await callBackend('deleteCount', { date })
        clearDraftForDate(date)
        applyServerData(data)
        showToast('স্টক গণনা মুছে ফেলা হয়েছে', 'info')
      } catch (err) {
        showToast(err.message || 'ডিলিট করা যায়নি', 'error')
      } finally {
        saving.value = false
      }
      return
    }

    db.counts = (db.counts || []).filter((c) => c.date !== date)
    db.details = (db.details || []).filter((d) => d.date !== date)
    clearDraftForDate(date)
    db.counts = recomputeLocalCounts(db.counts, db.details)
    persistLocalDb()
    if (selectedDate.value === date) loadDateIntoForm(date)
    showToast('স্টক গণনা মুছে ফেলা হয়েছে', 'info')
  }

  return {
    selectedDate,
    formQty,
    formCost,
    formPeriodType,
    formNotes,
    updateCatalogCosts,
    countSearch,
    countCategoryFilter,
    countViewFilter,
    isTodayDate,
    isQtyCached,
    isCostCached,
    isPeriodCached,
    isNotesCached,
    cachedItemEditCount,
    cachedEditCount,
    onQtyInput,
    onCostInput,
    stepQty,
    lineTotal,
    liveItemsCounted,
    liveTotalUnits,
    liveTotalInvested,
    liveLowStockCount,
    liveChangeAmount,
    isSavedDay,
    latestPriorCountDate,
    groupedCountItems,
    loadDateIntoForm,
    clearAllDrafts,
    shiftDate,
    openDate,
    copyPreviousCount,
    clearAllInputs,
    saveCount,
    deleteCount
  }
}
