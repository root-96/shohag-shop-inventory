import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEYS } from '../src/utils/constants.js'
import { addDaysIso } from '../src/utils/date.js'
import { resetAppStore, useAppStore } from '../src/composables/useAppStore.js'

function createLocalDemoStore() {
  localStorage.setItem(STORAGE_KEYS.MODE, 'demo')
  resetAppStore()
  const store = useAppStore()
  store.loadDateIntoForm(store.selectedDate.value)
  return store
}

describe('App composables (Local Demo isolation)', () => {
  beforeEach(() => {
    localStorage.clear()
    resetAppStore()
  })

  it('persists count drafts synchronously, highlights cached edits, survives reload, and clears on save', async () => {
    const store = createLocalDemoStore()
    store.selectedDate.value = '2026-12-20'
    store.loadDateIntoForm('2026-12-20')

    const item = store.activeCatalog.value[0]
    expect(item).toBeTruthy()
    expect(store.isQtyCached(item.itemId)).toBe(false)
    expect(store.isCostCached(item.itemId)).toBe(false)

    store.onQtyInput(item.itemId, '12')
    store.onCostInput(item.itemId, '375')

    expect(store.formQty[item.itemId]).toBe(12)
    expect(store.formCost[item.itemId]).toBe(375)
    expect(store.isQtyCached(item.itemId)).toBe(true)
    expect(store.isCostCached(item.itemId)).toBe(true)
    expect(store.cachedItemEditCount.value).toBe(1)
    expect(store.cachedEditCount.value).toBe(2)

    // Verify written immediately to localStorage (no deep watcher lag)
    const rawDraft = JSON.parse(localStorage.getItem(STORAGE_KEYS.COUNT_DRAFT) || '{}')
    expect(rawDraft['2026-12-20'].qtys[item.itemId]).toBe(12)
    expect(rawDraft['2026-12-20'].costs[item.itemId]).toBe(375)

    // Simulate reload
    resetAppStore()
    const reloaded = useAppStore()
    reloaded.selectedDate.value = '2026-12-20'
    reloaded.loadDateIntoForm('2026-12-20')
    expect(reloaded.formQty[item.itemId]).toBe(12)
    expect(reloaded.formCost[item.itemId]).toBe(375)
    expect(reloaded.isQtyCached(item.itemId)).toBe(true)
    expect(reloaded.isCostCached(item.itemId)).toBe(true)

    // Save stocktake clears draft cache
    await reloaded.saveCount()
    expect(reloaded.isQtyCached(item.itemId)).toBe(false)
    expect(reloaded.isCostCached(item.itemId)).toBe(false)
    expect(reloaded.cachedEditCount.value).toBe(0)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.COUNT_DRAFT) || '{}')['2026-12-20']).toBeUndefined()
  })

  it('copies previous stocktake into draft cache', () => {
    const store = createLocalDemoStore()
    store.selectedDate.value = '2026-12-21'
    store.loadDateIntoForm('2026-12-21')

    expect(store.latestPriorCountDate.value).toBe('2026-12-14')
    store.copyPreviousCount()
    expect(store.cachedEditCount.value).toBeGreaterThan(0)
    expect(store.liveTotalInvested.value).toBe(35185)
  })

  it('unlocks with Local Demo PIN 1234 and locks automatically after midnight rollover', async () => {
    const store = createLocalDemoStore()
    expect(store.isUnlocked.value).toBe(false)

    store.pinInput.value = '1234'
    await store.unlockWithPin()
    expect(store.isUnlocked.value).toBe(true)

    // Advance today past pinExpiresOn
    store.today.value = addDaysIso(store.today.value, 1)
    expect(store.isUnlocked.value).toBe(false)
  })

  it('tracks catalogDirty and blocks saveCatalog when an item name is empty', async () => {
    const store = createLocalDemoStore()
    expect(store.catalogDirty.value).toBe(false)

    store.newCategoryName.value = 'Smartwatch'
    store.addCategoryOnly()
    expect(store.catalogDirty.value).toBe(true)
    expect(store.allCategories.value).toContain('Smartwatch')

    // Clear an item name -> saveCatalog should warn and keep catalogDirty true
    const target = store.db.catalog[0]
    const originalName = target.itemName
    target.itemName = '   '
    await store.saveCatalog()
    expect(store.catalogDirty.value).toBe(true)
    expect(store.toastState.type).toBe('warning')

    // Restore name -> saveCatalog succeeds and clears catalogDirty
    target.itemName = originalName
    await store.saveCatalog()
    expect(store.catalogDirty.value).toBe(false)
  })

  it('computes chronological changeAmount in useReport even when db.counts is out of order', () => {
    const store = createLocalDemoStore()
    // Reverse order + bogus stale changeAmount values
    store.db.counts = [
      { date: '2026-11-30', periodType: 'Monthly', itemsCounted: 10, totalUnits: 50, totalInvested: 10000, changeAmount: 999, lowStockCount: 0, notes: '' },
      { date: '2026-12-14', periodType: 'Weekly', itemsCounted: 12, totalUnits: 60, totalInvested: 15500, changeAmount: -888, lowStockCount: 0, notes: '' },
      { date: '2026-12-07', periodType: 'Weekly', itemsCounted: 11, totalUnits: 55, totalInvested: 12000, changeAmount: 777, lowStockCount: 0, notes: '' }
    ]

    expect(store.sortedCountsDesc.value.map((c) => c.date)).toEqual(['2026-12-14', '2026-12-07', '2026-11-30'])
    expect(store.sortedCountsDesc.value.map((c) => c.changeAmount)).toEqual([3500, 2000, 0])
  })

  it('tracks per-field catalog dirty state against baseline and clears after saveCatalog', async () => {
    const store = createLocalDemoStore()
    const item = store.db.catalog[0]
    const originalName = item.itemName
    const originalCost = item.unitCost
    const originalActive = item.active

    expect(store.isCatalogFieldDirty(item, 'itemName')).toBe(false)
    expect(store.isCatalogFieldDirty(item, 'unitCost')).toBe(false)
    expect(store.isCatalogFieldDirty(item, 'active')).toBe(false)
    expect(store.catalogDirty.value).toBe(false)

    // Single field edit sets catalogDirty and reverting clears it automatically
    item.itemName = `${originalName} Pro`
    expect(store.isCatalogFieldDirty(item, 'itemName')).toBe(true)
    expect(store.catalogDirty.value).toBe(true)
    item.itemName = originalName
    expect(store.isCatalogFieldDirty(item, 'itemName')).toBe(false)
    expect(store.catalogDirty.value).toBe(false)

    item.itemName = `${originalName} Pro`
    item.unitCost = originalCost + 25
    item.active = !originalActive
    expect(store.isCatalogFieldDirty(item, 'itemName')).toBe(true)
    expect(store.isCatalogFieldDirty(item, 'unitCost')).toBe(true)
    expect(store.isCatalogFieldDirty(item, 'active')).toBe(true)
    expect(store.catalogDirty.value).toBe(true)

    item.itemName = originalName
    expect(store.isCatalogFieldDirty(item, 'itemName')).toBe(false)
    expect(store.catalogDirty.value).toBe(true)

    await store.saveCatalog()
    expect(store.isCatalogFieldDirty(item, 'unitCost')).toBe(false)
    expect(store.isCatalogFieldDirty(item, 'active')).toBe(false)
    expect(store.catalogDirty.value).toBe(false)
  })
})
