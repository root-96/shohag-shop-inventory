export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function daysInMonth(year, month) {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function pad2(n) {
  return String(n).padStart(2, '0')
}

export function parseIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim())
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null
  return { year, month, day }
}

export function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function nowDateTimeStr() {
  const d = new Date()
  return `${todayIso()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
}

export function addDaysIso(isoDate, daysToAdd) {
  const p = parseIsoDate(isoDate)
  if (!p) return isoDate
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + daysToAdd))
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
}

/** Strict DD/MM/YYYY formatting without timezone drift */
export function fmtDate(d) {
  if (!d) return '—'
  const s = String(d).trim()
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s
  const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (ymd) {
    const p = parseIsoDate(`${ymd[1]}-${ymd[2]}-${ymd[3]}`)
    if (p) return `${pad2(p.day)}/${pad2(p.month)}/${p.year}`
  }
  const dt = new Date(s)
  if (!Number.isNaN(dt.getTime())) {
    return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`
  }
  return s
}
