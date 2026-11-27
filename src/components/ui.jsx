import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { initials } from '../lib/format'

const cx = (...c) => c.filter(Boolean).join(' ')
export { cx }

const BTN = {
  primary: 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-indigo-600 disabled:bg-indigo-300',
  secondary: 'bg-white text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  danger: 'bg-rose-600 text-white shadow-sm hover:bg-rose-500 focus-visible:outline-rose-600 disabled:bg-rose-300',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:text-slate-300',
  soft: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
}
const SIZE = { sm: 'px-2.5 py-1.5 text-xs gap-1.5', md: 'px-3.5 py-2 text-sm gap-2', lg: 'px-4 py-2.5 text-sm gap-2' }

export function Button({ variant = 'primary', size = 'md', loading = false, icon, className, children, disabled, type = 'button', ...p }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx('inline-flex items-center justify-center rounded-lg font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed', BTN[variant], SIZE[size], className)}
      {...p}
    >
      {loading ? <Spinner className="h-4 w-4" /> : icon ? <Icon name={icon} className="h-4 w-4" strokeWidth={2} /> : null}
      {children}
    </button>
  )
}

export function IconButton({ icon, label, className, ...p }) {
  return (
    <button type="button" title={label} aria-label={label} className={cx('rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900', className)} {...p}>
      <Icon name={icon} className="h-4.5 w-4.5" />
    </button>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={cx('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner className="h-7 w-7 text-indigo-600" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

const inputBase = 'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 disabled:bg-slate-50 disabled:text-slate-500'

export function Field({ label, hint, error, required, children, className }) {
  return (
    <label className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}{required && <span className="text-rose-500"> *</span>}
        </span>
      )}
      {children}
      {error ? <span className="mt-1 block text-xs text-rose-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  )
}
export function Input({ className, ...p }) { return <input className={cx(inputBase, className)} {...p} /> }
export function Textarea({ className, rows = 3, ...p }) { return <textarea rows={rows} className={cx(inputBase, className)} {...p} /> }
export function Select({ className, options = [], placeholder, ...p }) {
  return (
    <select className={cx(inputBase, 'pr-8', className)} {...p}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <div className={cx('relative', className)}>
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx(inputBase, 'pl-9')} />
    </div>
  )
}

const BADGE = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
}
export const DOT = { slate: 'bg-slate-400', blue: 'bg-blue-500', indigo: 'bg-indigo-500', violet: 'bg-violet-500', amber: 'bg-amber-500', emerald: 'bg-emerald-500', rose: 'bg-rose-500' }

export function Badge({ color = 'slate', children, dot = false, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', BADGE[color] || BADGE.slate, className)}>
      {dot && <span className={cx('h-1.5 w-1.5 rounded-full', DOT[color])} />}
      {children}
    </span>
  )
}
export function OptionBadge({ list, value }) {
  const o = list.find((x) => x.value === value)
  if (!o) return <span className="text-slate-400">—</span>
  return <Badge color={o.color} dot>{o.label}</Badge>
}

export function Card({ className, children, ...p }) {
  return <div className={cx('rounded-xl bg-white shadow-sm ring-1 ring-slate-200', className)} {...p}>{children}</div>
}

export function Avatar({ name, size = 'md', className }) {
  const s = { sm: 'h-7 w-7 text-[11px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm' }[size]
  const hues = ['bg-indigo-100 text-indigo-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-800', 'bg-rose-100 text-rose-700', 'bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700']
  const h = [...String(name || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length
  return <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', s, hues[h], className)}>{initials(name)}</span>
}

export function EmptyState({ icon = 'bolt', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 rounded-full bg-indigo-50 p-3 text-indigo-600"><Icon name={icon} className="h-6 w-6" /></div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    setTimeout(() => (ref.current?.querySelector('input:not([disabled]),select:not([disabled]),textarea:not([disabled])') || ref.current?.querySelector('button'))?.focus(), 30)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }[size]
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} className={cx('animate-fade-in relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', w)}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <IconButton icon="x" label="Close" onClick={onClose} />
        </div>
        <div className="scroll-thin overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title = 'Are you sure?', message, confirmLabel = 'Delete', onConfirm, onClose, danger = true }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const go = async () => {
    setBusy(true)
    try { await onConfirm(); onClose() } catch (e) { toast.error(e) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={go}>{confirmLabel}</Button></>}>
      <p className="text-sm text-slate-600">{message}</p>
    </Modal>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="scroll-thin -mx-1 mb-5 flex gap-1 overflow-x-auto border-b border-slate-200 px-1">
      {tabs.map((t) => (
        <button key={t.value} type="button" onClick={() => onChange(t.value)}
          className={cx('-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition',
            value === t.value ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700')}>
          {t.label}
          {t.count !== undefined && <span className={cx('rounded-full px-1.5 py-0.5 text-[11px]', value === t.value ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600')}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} title={o.title}
          className={cx('flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition', value === o.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
          {o.icon && <Icon name={o.icon} className="h-4 w-4" />}{o.label}
        </button>
      ))}
    </div>
  )
}

export function StatCard({ label, value, icon, hint, tone = 'indigo' }) {
  const tones = { indigo: 'bg-indigo-50 text-indigo-600', emerald: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', rose: 'bg-rose-50 text-rose-600', sky: 'bg-sky-50 text-sky-600', violet: 'bg-violet-50 text-violet-600' }
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-1.5 truncate text-2xl font-bold text-slate-900">{value}</p>
          {hint && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
        </div>
        {icon && <div className={cx('rounded-lg p-2', tones[tone])}><Icon name={icon} className="h-5 w-5" /></div>}
      </div>
    </Card>
  )
}

export function ProgressBar({ value, max, tone = 'indigo' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  const over = max > 0 && value > max
  const c = over ? 'bg-rose-500' : { indigo: 'bg-indigo-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500' }[tone]
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={cx('h-full rounded-full transition-all', c)} style={{ width: `${pct}%` }} /></div>
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext(null)
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((type, msg) => {
    const id = Math.random().toString(36).slice(2)
    setItems((l) => [...l, { id, type, msg }])
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 4200)
  }, [])
  const api = useRef(null)
  if (!api.current) {
    api.current = {
      success: (m) => push('success', m),
      error: (e) => {
        const code = e?.code || ''
        const m = typeof e === 'string' ? e : code === 'permission-denied' || code === 'firestore/permission-denied'
          ? 'You do not have permission to do that.' : (e?.message || 'Something went wrong').replace(/^Firebase:\s*/, '')
        push('error', m)
      },
      info: (m) => push('info', m),
    }
  }
  return (
    <ToastCtx.Provider value={api.current}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6">
        {items.map((t) => (
          <div key={t.id} className={cx('animate-fade-in pointer-events-auto flex max-w-sm items-start gap-2.5 rounded-xl px-4 py-3 text-sm shadow-lg ring-1',
            t.type === 'error' ? 'bg-rose-50 text-rose-800 ring-rose-200' : t.type === 'success' ? 'bg-white text-slate-800 ring-slate-200' : 'bg-slate-900 text-white ring-slate-900')}>
            <Icon name={t.type === 'error' ? 'x' : 'checkCircle'} className={cx('mt-0.5 h-4 w-4 shrink-0', t.type === 'success' && 'text-emerald-600')} strokeWidth={2} />
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)
