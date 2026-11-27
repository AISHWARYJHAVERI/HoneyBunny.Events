const pad = (n) => String(n).padStart(2, '0')

export function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseLocal(s) {
  if (!s) return null
  const d = new Date(s.length === 10 ? `${s}T00:00` : s)
  return Number.isNaN(d.getTime()) ? null : d
}

export function fmtDate(s, opts = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) {
  const d = parseLocal(s)
  return d ? d.toLocaleDateString(undefined, opts) : '—'
}
export const fmtShortDate = (s) => fmtDate(s, { month: 'short', day: 'numeric' })

export function fmtDateTime(s) {
  const d = parseLocal(s)
  if (!d) return '—'
  if (!s.includes('T')) return fmtDate(s)
  return `${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} · ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
}

export function fmtMoney(n, currency = 'USD') {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0 }).format(Number(n) || 0)
  } catch {
    return `${currency} ${Math.round(Number(n) || 0)}`
  }
}

export const fmtNumber = (n) => new Intl.NumberFormat().format(Number(n) || 0)

export function tsToDate(ts) {
  if (!ts) return null
  if (typeof ts.toDate === 'function') return ts.toDate()
  const d = new Date(ts)
  return Number.isNaN(d.getTime()) ? null : d
}

export function timeAgo(ts) {
  const d = tsToDate(ts)
  if (!d) return 'just now'
  const s = Math.round((Date.now() - d.getTime()) / 1000)
  if (s < 45) return 'just now'
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  for (const [u, sec] of units) if (s >= sec) return rtf.format(-Math.floor(s / sec), u)
  return 'just now'
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

// CSV export with protection against spreadsheet formula injection.
function csvCell(v) {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function downloadCSV(filename, rows, columns) {
  const head = columns.map((c) => csvCell(c.label)).join(',')
  const body = rows.map((r) => columns.map((c) => csvCell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','))
  const blob = new Blob(['﻿' + [head, ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const isEmail = (s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s).trim())

export function safeUrl(u) {
  if (!u) return null
  const s = /^https?:\/\//i.test(u) ? u : `https://${u}`
  try {
    const url = new URL(s)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

export function authErrorMessage(err) {
  const code = err?.code || ''
  const map = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/invalid-login-credentials': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/user-not-found': 'No account found with that email.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password is too weak. Use at least 8 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/requires-recent-login': 'Please sign in again to do this.',
    'auth/user-disabled': 'This account has been disabled.',
    'permission-denied': 'You do not have permission to do that.',
  }
  return map[code] || err?.message?.replace(/^Firebase:\s*/, '') || 'Something went wrong.'
}
