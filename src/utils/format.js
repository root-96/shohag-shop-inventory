import { DEFAULT_CURRENCY } from './constants.js'

/** Unwraps Vue reactive Proxy wrappers safely */
export function clone(v) {
  return JSON.parse(JSON.stringify(v))
}

export function numVal(v) {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function isZeroValue(v) {
  if (v === '' || v === null || v === undefined) return false
  if (typeof v === 'number') return v === 0
  const cleaned = String(v).replace(/[,\s৳]/g, '').trim()
  if (!cleaned) return false
  const n = Number(cleaned)
  return Number.isFinite(n) && n === 0
}

export function lineTotalCalc(qty, unitCost) {
  return Math.round(numVal(qty) * numVal(unitCost) * 100) / 100
}

export function fmtMoney(n, currency = DEFAULT_CURRENCY) {
  return currency + Math.round(Number(n) || 0).toLocaleString('en-IN')
}

export function fmtSigned(n, currency = DEFAULT_CURRENCY) {
  const v = Math.round(Number(n) || 0)
  return (v > 0 ? '+' : v < 0 ? '-' : '') + currency + Math.abs(v).toLocaleString('en-IN')
}

export function periodBadgeClass(period) {
  if (period === 'Monthly') return 'text-bg-primary'
  if (period === 'Special') return 'text-bg-warning'
  return 'badge-subtle border'
}
