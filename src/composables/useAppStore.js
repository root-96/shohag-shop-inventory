import { APP_RELEASE_DATE, APP_VERSION, UNIT_OPTIONS } from '../utils/constants.js'
import { openDatePicker } from '../utils/browser.js'
import { fmtDate } from '../utils/date.js'
import {
  fmtMoney as rawFmtMoney,
  fmtSigned as rawFmtSigned,
  numVal,
  periodBadgeClass
} from '../utils/format.js'
import { createAuthSyncStore } from './useAuthSync.js'
import { createCatalogStore } from './useCatalog.js'
import { createCountStore } from './useCount.js'
import { createReportStore } from './useReport.js'
import { createUiStore } from './useUi.js'

let storeInstance = null

export function useAppStore() {
  if (storeInstance) return storeInstance

  let catalog = null
  let count = null

  const ui = createUiStore()

  const auth = createAuthSyncStore({
    isGasHosted: ui.isGasHosted,
    dialogRefs: ui.dialogRefs,
    closeConnectModal: ui.closeConnectModal,
    showToast: ui.showToast,
    showDialog: ui.showDialog,
    onDataLoaded: () => {
      catalog?.clearDeletedIds()
      count?.loadDateIntoForm(count.selectedDate.value)
    },
    clearAllDrafts: () => count?.clearAllDrafts()
  })

  catalog = createCatalogStore({
    db: auth.db,
    isGasHosted: ui.isGasHosted,
    effectiveApiUrl: auth.effectiveApiUrl,
    saving: auth.saving,
    dialogRefs: ui.dialogRefs,
    callBackend: auth.callBackend,
    applyServerData: auth.applyServerData,
    persistLocalDb: auth.persistLocalDb,
    showToast: ui.showToast,
    showDialog: ui.showDialog,
    reloadCountForm: () => count?.loadDateIntoForm(count.selectedDate.value),
    onQuickAddQty: (itemId, qtyStr) => count?.onQtyInput(itemId, qtyStr)
  })

  count = createCountStore({
    db: auth.db,
    isGasHosted: ui.isGasHosted,
    effectiveApiUrl: auth.effectiveApiUrl,
    saving: auth.saving,
    activeTab: ui.activeTab,
    activeCatalog: catalog.activeCatalog,
    callBackend: auth.callBackend,
    applyServerData: auth.applyServerData,
    persistLocalDb: auth.persistLocalDb,
    showToast: ui.showToast,
    showDialog: ui.showDialog
  })

  const report = createReportStore({
    db: auth.db,
    shopName: auth.shopName,
    currency: auth.currency,
    activeCatalog: catalog.activeCatalog,
    activeTab: ui.activeTab,
    countViewFilter: count.countViewFilter,
    countCategoryFilter: count.countCategoryFilter,
    showToast: ui.showToast
  })

  const fmtMoney = (n) => rawFmtMoney(n, auth.currency.value)
  const fmtSigned = (n) => rawFmtSigned(n, auth.currency.value)

  storeInstance = {
    APP_VERSION,
    APP_RELEASE_DATE,
    unitOptions: UNIT_OPTIONS,
    fmtDate,
    openDatePicker,
    fmtMoney,
    fmtSigned,
    numVal,
    periodBadgeClass,
    ...ui,
    ...auth,
    ...catalog,
    ...count,
    ...report
  }

  return storeInstance
}
