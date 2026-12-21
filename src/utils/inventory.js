import { fmtDate as defaultFmtDate } from './date.js'
import { fmtMoney as defaultFmtMoney, fmtSigned as defaultFmtSigned, lineTotalCalc, numVal } from './format.js'

export function computeLiveTotals(activeCatalog, formQty, formCost) {
  let itemsCounted = 0
  let totalUnits = 0
  let totalInvested = 0
  let lowStockCount = 0

  for (const it of activeCatalog || []) {
    const qty = numVal(formQty[it.itemId])
    if (qty > 0) itemsCounted += 1
    totalUnits += qty
    totalInvested += lineTotalCalc(qty, formCost[it.itemId])
    if (it.minQty > 0 && qty <= it.minQty) lowStockCount += 1
  }

  return {
    itemsCounted,
    totalUnits,
    totalInvested: Math.round(totalInvested * 100) / 100,
    lowStockCount
  }
}

export function computeDraftCounts(draft) {
  if (!draft) return { itemEditCount: 0, totalEditCount: 0 }
  const qtyKeys = Object.keys(draft.qtys || {})
  const costKeys = Object.keys(draft.costs || {})
  const itemIds = new Set([...qtyKeys, ...costKeys])
  let totalEditCount = qtyKeys.length + costKeys.length
  if (draft.periodType !== undefined) totalEditCount += 1
  if (draft.notes !== undefined) totalEditCount += 1
  return { itemEditCount: itemIds.size, totalEditCount }
}

export function recomputeLocalCounts(counts, details) {
  const countsMap = new Map((counts || []).map((c) => [c.date, c]))
  const dates = Array.from(countsMap.keys()).sort((a, b) => a.localeCompare(b))
  let prevInvested = null
  const rebuilt = []

  for (const dt of dates) {
    const base = countsMap.get(dt)
    const dayRows = (details || []).filter((d) => d.date === dt)
    const itemsCounted = dayRows.filter((d) => Number(d.qty) > 0).length
    const totalUnits = dayRows.reduce((s, d) => s + (Number(d.qty) || 0), 0)
    const totalInvested = dayRows.reduce((s, d) => s + (Number(d.lineTotal) || 0), 0)
    const changeAmount = prevInvested === null ? 0 : totalInvested - prevInvested
    prevInvested = totalInvested
    rebuilt.push({
      ...base,
      itemsCounted,
      totalUnits,
      totalInvested,
      changeAmount
    })
  }

  return rebuilt.sort((a, b) => b.date.localeCompare(a.date))
}

export function buildCategoryBreakdown(details, targetDate) {
  if (!targetDate) return []
  const rows = (details || []).filter((d) => d.date === targetDate && Number(d.qty) > 0)
  if (rows.length === 0) return []
  const map = new Map()
  let grand = 0

  for (const r of rows) {
    const cat = r.category || 'General'
    if (!map.has(cat)) map.set(cat, { category: cat, items: 0, units: 0, invested: 0 })
    const entry = map.get(cat)
    entry.items += 1
    entry.units += Number(r.qty) || 0
    const line = Number(r.lineTotal) || Number(r.qty) * Number(r.unitCost) || 0
    entry.invested += line
    grand += line
  }

  return Array.from(map.values())
    .map((x) => ({
      ...x,
      pct: grand > 0 ? Math.round((x.invested / grand) * 100) : 0
    }))
    .sort((a, b) => b.invested - a.invested)
}

export function findLowStockItems(activeCatalog, details, latestDate) {
  if (!latestDate) return []
  const qtyByItem = {}
  for (const d of details || []) {
    if (d.date === latestDate) qtyByItem[d.itemId] = Number(d.qty) || 0
  }
  return (activeCatalog || [])
    .filter((it) => it.minQty > 0 && (qtyByItem[it.itemId] ?? 0) <= it.minQty)
    .map((it) => ({
      itemId: it.itemId,
      itemName: it.itemName,
      category: it.category,
      unit: it.unit,
      minQty: it.minQty,
      qty: qtyByItem[it.itemId] ?? 0
    }))
}

export function groupCountItems(activeCatalog, formQty, formCost, { query = '', category = 'ALL', view = 'all', isItemCached = () => false } = {}) {
  const q = String(query || '').trim().toLowerCase()
  const filtered = (activeCatalog || []).filter((it) => {
    if (category !== 'ALL' && it.category !== category) return false
    if (q && !it.itemName.toLowerCase().includes(q) && !(it.note || '').toLowerCase().includes(q)) return false
    const qty = numVal(formQty[it.itemId])
    if (view === 'stocked' && qty <= 0) return false
    if (view === 'low' && !(it.minQty > 0 && qty <= it.minQty)) return false
    if (view === 'cached' && !isItemCached(it.itemId)) return false
    return true
  })

  const groupsMap = new Map()
  for (const it of filtered) {
    if (!groupsMap.has(it.category)) {
      groupsMap.set(it.category, { category: it.category, items: [], subtotal: 0 })
    }
    const g = groupsMap.get(it.category)
    g.items.push(it)
    g.subtotal += lineTotalCalc(formQty[it.itemId], formCost[it.itemId])
  }
  return Array.from(groupsMap.values())
}

export function nextItemId(catalog) {
  let maxNum = 0
  let maxSort = 0
  for (const c of catalog || []) {
    const m = String(c.itemId || '').match(/ITM-(\d+)/i)
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10))
    maxSort = Math.max(maxSort, Number(c.sortOrder) || 0)
  }
  return {
    itemId: 'ITM-' + String(maxNum + 1).padStart(3, '0'),
    sortOrder: maxSort + 1
  }
}

export function buildCountItemsPayload(activeCatalog, fullCatalog, existingDateDetails, formQty, formCost) {
  const itemsPayload = (activeCatalog || []).map((it) => ({
    itemId: it.itemId,
    category: it.category,
    itemName: it.itemName,
    unit: it.unit,
    qty: numVal(formQty[it.itemId]),
    unitCost: numVal(formCost[it.itemId])
  }))

  const included = new Set(itemsPayload.map((x) => x.itemId))
  const byId = new Map((fullCatalog || []).map((c) => [c.itemId, c]))

  for (const det of existingDateDetails || []) {
    if (included.has(det.itemId)) continue
    included.add(det.itemId)
    const catItem = byId.get(det.itemId)
    itemsPayload.push({
      itemId: det.itemId,
      category: catItem?.category || det.category || 'General',
      itemName: catItem?.itemName || det.itemName || det.itemId,
      unit: catItem?.unit || det.unit || 'pcs',
      qty: 0,
      unitCost: catItem ? numVal(catItem.unitCost) : numVal(det.unitCost)
    })
  }

  return itemsPayload
}

export function applyDraftOverlay(baseline, draft) {
  const qtys = { ...(baseline?.qtys || {}) }
  const costs = { ...(baseline?.costs || {}) }
  let periodType = baseline?.periodType || 'Weekly'
  let notes = baseline?.notes || ''

  if (draft) {
    if (draft.periodType !== undefined) periodType = draft.periodType
    if (draft.notes !== undefined) notes = draft.notes
    if (draft.qtys) {
      for (const [id, q] of Object.entries(draft.qtys)) {
        if (Object.prototype.hasOwnProperty.call(qtys, id)) qtys[id] = q
      }
    }
    if (draft.costs) {
      for (const [id, c] of Object.entries(draft.costs)) {
        if (Object.prototype.hasOwnProperty.call(costs, id)) costs[id] = c
      }
    }
  }

  return { periodType, notes, qtys, costs }
}

export function buildWhatsAppSummary({
  shopName,
  latest,
  categoryBreakdown = [],
  lowStockCount = 0,
  fmtDate = defaultFmtDate,
  fmtMoney = defaultFmtMoney,
  fmtSigned = defaultFmtSigned
}) {
  if (!latest) return ''
  const cats = categoryBreakdown
    .slice(0, 6)
    .map((c) => `• ${c.category}: ${fmtMoney(c.invested)} (${c.pct}%)`)
    .join('\n')

  return [
    `📦 *${shopName} — Stock Inventory*`,
    `📅 তারিখ: ${fmtDate(latest.date)} (${latest.periodType})`,
    `💰 মোট স্টক ইনভেস্ট: *${fmtMoney(latest.totalInvested)}*`,
    `📊 আগের তুলনায়: ${fmtSigned(latest.changeAmount)}`,
    `🔢 আইটেম / ইউনিট: ${latest.itemsCounted} / ${latest.totalUnits}`,
    lowStockCount > 0 ? `⚠️ লো-স্টক আইটেম: ${lowStockCount} টি` : '✅ কোনো লো-স্টক নেই',
    cats ? `\n*ক্যাটাগরি হিসাব:*\n${cats}` : ''
  ]
    .filter(Boolean)
    .join('\n')
}
