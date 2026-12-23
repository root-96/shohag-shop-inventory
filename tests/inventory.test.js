import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { addDaysIso, fmtDate, parseIsoDate } from '../src/utils/date.js'
import { fmtMoney, fmtSigned, isZeroValue, lineTotalCalc, numVal, periodBadgeClass } from '../src/utils/format.js'
import {
  applyDraftOverlay,
  buildCategoryBreakdown,
  buildCountItemsPayload,
  buildWhatsAppSummary,
  computeDraftCounts,
  computeLiveTotals,
  findLowStockItems,
  groupCountItems,
  nextItemId,
  recomputeLocalCounts
} from '../src/utils/inventory.js'
import { createSeedDb } from '../src/utils/demo.js'

describe('Date utilities (strict dd/mm/yyyy)', () => {
  it('formats ISO, timestamp, and dd/mm/yyyy dates strictly as dd/mm/yyyy', () => {
    expect(fmtDate('2026-12-21')).toBe('21/12/2026')
    expect(fmtDate('2026-01-05')).toBe('05/01/2026')
    expect(fmtDate('2026-12-19 17:07:24')).toBe('19/12/2026')
    expect(fmtDate('18/12/2026')).toBe('18/12/2026')
    expect(fmtDate('')).toBe('—')
  })

  it('validates leap years and day arithmetic cleanly', () => {
    expect(parseIsoDate('2026-02-28')).toEqual({ year: 2026, month: 2, day: 28 })
    expect(parseIsoDate('2026-02-29')).toBeNull()
    expect(parseIsoDate('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 })
    expect(addDaysIso('2026-12-20', 1)).toBe('2026-12-21')
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('Format helpers', () => {
  it('handles numeric clamping and money formatting', () => {
    expect(numVal(-5)).toBe(0)
    expect(numVal('abc')).toBe(0)
    expect(numVal('12.5')).toBe(12.5)
    expect(lineTotalCalc(4, 340)).toBe(1360)
    expect(fmtMoney(35185)).toBe('৳35,185')
    expect(fmtSigned(6150)).toBe('+৳6,150')
    expect(fmtSigned(-7655)).toBe('-৳7,655')
    expect(fmtSigned(0)).toBe('৳0')
    expect(periodBadgeClass('Monthly')).toBe('text-bg-primary')
    expect(periodBadgeClass('Special')).toBe('text-bg-warning')
    expect(periodBadgeClass('Weekly')).toBe('badge-subtle border')
  })

  it('detects numeric zero values without flagging empty strings or non-zero numbers', () => {
    expect(isZeroValue(0)).toBe(true)
    expect(isZeroValue('0')).toBe(true)
    expect(isZeroValue('0.00')).toBe(true)
    expect(isZeroValue('৳ 0')).toBe(true)
    expect(isZeroValue('')).toBe(false)
    expect(isZeroValue('   ')).toBe(false)
    expect(isZeroValue(null)).toBe(false)
    expect(isZeroValue(undefined)).toBe(false)
    expect(isZeroValue(5)).toBe(false)
    expect(isZeroValue('12.5')).toBe(false)
    expect(isZeroValue('abc')).toBe(false)
  })
})

describe('Inventory domain calculations', () => {
  const seed = createSeedDb()

  it('computes live totals and low stock count accurately', () => {
    const qty = { 'ITM-001': 10, 'ITM-002': 4, 'ITM-003': 0 }
    const cost = { 'ITM-001': 360, 'ITM-002': 190, 'ITM-003': 460 }
    const catalog = seed.catalog.slice(0, 3) // minQty: 5, 6, 3
    const totals = computeLiveTotals(catalog, qty, cost)
    expect(totals.itemsCounted).toBe(2)
    expect(totals.totalUnits).toBe(14)
    expect(totals.totalInvested).toBe(4360)
    expect(totals.lowStockCount).toBe(2) // ITM-002 (4<=6) and ITM-003 (0<=3)
  })

  it('counts unique draft item edits and total draft edits', () => {
    expect(computeDraftCounts(null)).toEqual({ itemEditCount: 0, totalEditCount: 0 })
    expect(
      computeDraftCounts({
        qtys: { 'ITM-001': 10, 'ITM-002': 5 },
        costs: { 'ITM-001': 360 },
        periodType: 'Monthly',
        notes: 'test'
      })
    ).toEqual({ itemEditCount: 2, totalEditCount: 5 })
  })

  it('recomputes counts chronologically and returns newest first', () => {
    const rebuilt = recomputeLocalCounts(seed.counts, seed.details)
    expect(rebuilt.map((c) => c.date)).toEqual(['2026-12-14', '2026-12-07', '2026-11-30'])
    expect(rebuilt[0].totalInvested).toBe(35185)
    expect(rebuilt[0].changeAmount).toBe(6150)
    expect(rebuilt[1].totalInvested).toBe(29035)
    expect(rebuilt[1].changeAmount).toBe(-7655)
    expect(rebuilt[2].totalInvested).toBe(36690)
    expect(rebuilt[2].changeAmount).toBe(0)
  })

  it('builds sorted category breakdown with percentage share', () => {
    const bd = buildCategoryBreakdown(seed.details, '2026-12-14')
    expect(bd.length).toBe(5)
    expect(bd[0].category).toBe('Charger')
    expect(bd[0].invested).toBe(9540)
    expect(bd[0].pct).toBe(27)
    expect(bd.reduce((s, r) => s + r.invested, 0)).toBe(35185)
  })

  it('finds low stock items on latest count date', () => {
    const low = findLowStockItems(seed.catalog, seed.details, '2026-12-14')
    expect(low.map((x) => x.itemId)).toEqual(['ITM-002', 'ITM-006', 'ITM-012'])
  })

  it('filters and groups count items by query, category, stocked, low, and cached', () => {
    const qty = { 'ITM-001': 10, 'ITM-002': 4, 'ITM-004': 0 }
    const cost = { 'ITM-001': 340, 'ITM-002': 190, 'ITM-004': 85 }
    const items = [seed.catalog[0], seed.catalog[1], seed.catalog[3]]

    const stocked = groupCountItems(items, qty, cost, { view: 'stocked' })
    expect(stocked).toHaveLength(1)
    expect(stocked[0].items.map((x) => x.itemId)).toEqual(['ITM-001', 'ITM-002'])
    expect(stocked[0].subtotal).toBe(4160)

    const lowOnly = groupCountItems(items, qty, cost, { view: 'low' })
    expect(lowOnly.flatMap((g) => g.items.map((x) => x.itemId))).toEqual(['ITM-002', 'ITM-004'])

    const cachedOnly = groupCountItems(items, qty, cost, {
      view: 'cached',
      isItemCached: (id) => id === 'ITM-001'
    })
    expect(cachedOnly.flatMap((g) => g.items.map((x) => x.itemId))).toEqual(['ITM-001'])
  })

  it('generates next sequential item ID and sort order', () => {
    expect(nextItemId(seed.catalog)).toEqual({ itemId: 'ITM-017', sortOrder: 17 })
    expect(nextItemId([])).toEqual({ itemId: 'ITM-001', sortOrder: 1 })
  })

  it('merges draft overlay onto baseline without adding unknown item IDs', () => {
    const baseline = {
      periodType: 'Weekly',
      notes: 'base',
      qtys: { 'ITM-001': 2, 'ITM-002': 3 },
      costs: { 'ITM-001': 340, 'ITM-002': 190 }
    }
    const merged = applyDraftOverlay(baseline, {
      periodType: 'Monthly',
      notes: 'edited',
      qtys: { 'ITM-001': 10, 'ITM-999': 5 },
      costs: { 'ITM-002': 210 }
    })
    expect(merged).toEqual({
      periodType: 'Monthly',
      notes: 'edited',
      qtys: { 'ITM-001': 10, 'ITM-002': 3 },
      costs: { 'ITM-001': 340, 'ITM-002': 210 }
    })
  })

  it('builds count items payload and zeroes out previously saved inactive items', () => {
    const active = [seed.catalog[0]]
    const full = [seed.catalog[0], seed.catalog[1]]
    const existingDetails = [
      { itemId: 'ITM-001', category: 'Charger', itemName: '20W', unit: 'pcs', unitCost: 340, qty: 4 },
      { itemId: 'ITM-002', category: 'Charger', itemName: '18W', unit: 'pcs', unitCost: 190, qty: 7 }
    ]
    const payload = buildCountItemsPayload(active, full, existingDetails, { 'ITM-001': 9 }, { 'ITM-001': 350 })
    expect(payload).toHaveLength(2)
    expect(payload[0]).toMatchObject({ itemId: 'ITM-001', qty: 9, unitCost: 350 })
    expect(payload[1]).toMatchObject({ itemId: 'ITM-002', qty: 0, unitCost: 190 })
  })

  it('formats WhatsApp summary with strict dd/mm/yyyy date and shop name', () => {
    const bd = buildCategoryBreakdown(seed.details, '2026-12-14')
    const msg = buildWhatsAppSummary({
      shopName: 'বিসমিল্লাহ টেলিকম',
      latest: seed.counts[0],
      categoryBreakdown: bd,
      lowStockCount: 3
    })
    expect(msg).toContain('বিসমিল্লাহ টেলিকম')
    expect(msg).toContain('14/12/2026')
    expect(msg).toContain('৳35,185')
    expect(msg).toContain('+৳6,150')
    expect(msg).toContain('লো-স্টক আইটেম: 3 টি')
  })
})

describe('Client hygiene & branding', () => {
  it('contains no internal secondary PIN terminology in client files or docs', () => {
    const forbidden = /\b(master_pin|master\s+pin|admin\s+pin|pin_tier|pintier|9999)\b/i
    const rootDir = path.resolve(import.meta.dirname, '..')
    const filesToCheck = ['index.html', 'README.md', 'CHANGELOG.md', 'public/manifest.webmanifest']
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(js|vue|css)$/.test(entry.name)) filesToCheck.push(path.relative(rootDir, full))
      }
    }
    walk(path.join(rootDir, 'src'))
    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.join(rootDir, rel), 'utf8')
      expect(content, `Unexpected term in ${rel}`).not.toMatch(forbidden)
    }
  })
})
