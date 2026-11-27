import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { initials } from '../lib/format'

const cx = (...c) => c.filter(Boolean).join(' ')
export { cx }

/* ---------- Buttons ---------- */
const BTN = {
  primary: 'text-white bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 shadow-glow hover:brightness-110 hover:-translate-y-px active:translate-y-0 focus-visible:outline-indigo-600 disabled:from-indigo-300 disabled:to-violet-300 disabled:shadow-none',
  secondary: 'text-slate-700 bg-white/65 backdrop-blur border border-white/80 shadow-sm shadow-slate-900/5 hover:bg-white/95 hover:text-slate-900 hover:-translate-y-px active:translate-y-0 disabled:text-slate-400',
  danger: 'text-white bg-gradient-to-br from-rose-500 to-pink-600 shadow-[0_10px_24px_-8px_rgb(244_63_94/0.55)] hover:brightness-110 hover:-translate-y-px active:translate-y-0 focus-visible:outline-rose-600 disabled:opacity-60',
  ghost: 'text-slate-600 hover:bg-white/60 hover:text-slate-900 disabled:text-slate-300',
  soft: 'text-indigo-700 bg-indigo-500/10 border border-indigo-500/15 hover:bg-indigo-500/15',
  dangerGhost: 'text-rose-600 hover:bg-rose-500/10 hover:text-rose-700',
}
const SIZE = { sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg', md: 'h-10 px-4 text-sm gap-2 rounded-xl', lg: 'h-11 px-5 text-sm gap-2 rounded-xl' }

export function Button({ variant = 'primary', size = 'md', loading = false, icon, className, children, disabled, type = 'button', ...p }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx('inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:transform-none', BTN[variant], SIZE[size], className)}
      {...p}
    >
      {loading ? <Spinner className="h-4 w-4" /> : icon ? <Icon name={icon} className="h-4 w-4" strokeWidth={2} /> : null}
      {children}
    </button>
  )
}

export function IconButton({ icon, label, className, ...p }) {
  return (
    <button type="button" title={label} aria-label={label} className={cx('inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-white/70 hover:text-slate-900 hover:shadow-sm', className)} {...p}>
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
      <div className="glass flex h-14 w-14 items-center justify-center rounded-2xl"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}

/* ---------- Form controls ---------- */
const inputBase = 'block w-full rounded-xl border border-slate-900/10 bg-white/70 px-3.5 py-2.5 text-sm text-slate-900 shadow-[inset_0_1px_2px_rgb(15_23_42/0.06)] backdrop-blur placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white/95 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:bg-white/35 disabled:text-slate-500'

export function Field({ label, hint, error, required, children, className, as: Tag = 'label' }) {
  return (
    <Tag className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">
          {label}{required && <span className="text-rose-500"> *</span>}
        </span>
      )}
      {children}
      {error ? <span className="mt-1.5 block text-xs font-medium text-rose-600">{error}</span> : hint ? <span className="mt-1.5 block text-xs text-slate-500">{hint}</span> : null}
    </Tag>
  )
}
export function Input({ className, ...p }) { return <input className={cx(inputBase, className)} {...p} /> }
export function Textarea({ className, rows = 3, ...p }) { return <textarea rows={rows} className={cx(inputBase, 'resize-y', className)} {...p} /> }
export function Select({ className, options = [], placeholder, ...p }) {
  return (
    <select className={cx(inputBase, 'select-chevron cursor-pointer pr-9', className)} {...p}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <div className={cx('relative', className)}>
      <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx(inputBase, 'pl-10 pr-9')} />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search" className="absolute right-2 z-10 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-900/5 hover:text-slate-700">
          <Icon name="x" className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>
      )}
    </div>
  )
}

/* ---------- Badges & avatars ---------- */
const BADGE = {
  slate: 'bg-slate-500/10 text-slate-700 ring-slate-500/20',
  blue: 'bg-blue-500/10 text-blue-700 ring-blue-500/20',
  indigo: 'bg-indigo-500/10 text-indigo-700 ring-indigo-500/20',
  violet: 'bg-violet-500/10 text-violet-700 ring-violet-500/20',
  amber: 'bg-amber-400/15 text-amber-800 ring-amber-500/25',
  emerald: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20',
  rose: 'bg-rose-500/10 text-rose-700 ring-rose-500/20',
}
export const DOT = { slate: 'bg-slate-400', blue: 'bg-blue-500', indigo: 'bg-indigo-500', violet: 'bg-violet-500', amber: 'bg-amber-500', emerald: 'bg-emerald-500', rose: 'bg-rose-500' }
export const GRAD = {
  slate: 'from-slate-400 to-slate-500', blue: 'from-sky-400 to-blue-600', indigo: 'from-indigo-500 to-violet-600', violet: 'from-violet-500 to-fuchsia-500',
  amber: 'from-amber-400 to-orange-500', emerald: 'from-emerald-400 to-teal-600', rose: 'from-rose-500 to-pink-600', sky: 'from-sky-400 to-cyan-500',
}

export function Badge({ color = 'slate', children, dot = false, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset backdrop-blur', BADGE[color] || BADGE.slate, className)}>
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

export function Card({ className, children, hover = false, ...p }) {
  return <div className={cx('glass min-w-0 rounded-2xl', hover && 'transition duration-200 hover:-translate-y-0.5 hover:bg-white/70 hover:shadow-xl hover:shadow-indigo-900/10', className)} {...p}>{children}</div>
}

export function CardHeader({ title, subtitle, action, className }) {
  return (
    <div className={cx('flex items-center justify-between gap-3 border-b border-slate-900/[0.06] px-5 py-4', className)}>
      <div className="min-w-0">
        <h2 className="truncate font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}

const AVATAR_GRADS = ['from-indigo-500 to-violet-600', 'from-emerald-400 to-teal-600', 'from-amber-400 to-orange-500', 'from-rose-500 to-pink-600', 'from-sky-400 to-blue-600', 'from-fuchsia-500 to-purple-600']
export function Avatar({ name, size = 'md', className }) {
  const s = { sm: 'h-8 w-8 text-[11px]', md: 'h-10 w-10 text-xs', lg: 'h-12 w-12 text-sm' }[size]
  const h = [...String(name || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_GRADS.length
  return <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white shadow-md ring-2 ring-white/80', s, AVATAR_GRADS[h], className)}>{initials(name)}</span>
}

export function IconTile({ icon, tone = 'indigo', className, size = 'md' }) {
  const s = size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl'
  return (
    <div className={cx('flex shrink-0 items-center justify-center bg-gradient-to-br text-white shadow-lg ring-1 ring-white/40', GRAD[tone] || GRAD.indigo, s, className)}>
      <Icon name={icon} className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.9} />
    </div>
  )
}

export function EmptyState({ icon = 'bolt', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="relative mb-5">
        <div className="absolute inset-0 rounded-2xl bg-indigo-500/30 blur-xl" />
        <IconTile icon={icon} size="lg" className="relative" />
      </div>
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
        <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
    </div>
  )
}

/* ---------- Overlays ---------- */
export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => {
      if (window.matchMedia('(pointer: coarse)').matches) return // don't pop the keyboard on phones
      ;(ref.current?.querySelector('input:not([disabled]):not([type=checkbox]),select:not([disabled]),textarea:not([disabled])') || ref.current?.querySelector('button'))?.focus()
    }, 40)
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  const w = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' }[size]
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-fade-in absolute inset-0 bg-slate-950/35 backdrop-blur-sm" onClick={onClose} />
      <div ref={ref} className={cx('glass-strong animate-slide-up relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl sm:rounded-3xl', w)}>
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-slate-900/15 sm:hidden" />
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-3 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <IconButton icon="x" label="Close" onClick={onClose} className="-mr-2 -mt-1" />
        </div>
        <div className="scroll-thin overflow-y-auto px-5 pb-5 pt-1 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:px-6 [&>button]:w-full sm:[&>button]:w-auto">
            {footer}
          </div>
        )}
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
      <div className="flex gap-3">
        {danger && <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600"><Icon name="trash" className="h-5 w-5" /></div>}
        <p className="pt-1 text-sm leading-relaxed text-slate-600">{message}</p>
      </div>
    </Modal>
  )
}

/* ---------- Navigation controls ---------- */
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-scrollbar -mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:overflow-visible sm:px-0">
      <div className="glass inline-flex min-w-max gap-1 rounded-2xl p-1 sm:flex sm:min-w-0 sm:flex-wrap">
        {tabs.map((t) => (
          <button key={t.value} type="button" onClick={() => onChange(t.value)}
            className={cx('flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition',
              value === t.value ? 'bg-white text-indigo-700 shadow-md shadow-indigo-900/10' : 'text-slate-500 hover:bg-white/50 hover:text-slate-800')}>
            {t.label}
            {t.count !== undefined && <span className={cx('rounded-full px-1.5 py-0.5 text-[11px] font-bold', value === t.value ? 'bg-indigo-500/10 text-indigo-700' : 'bg-slate-900/[0.06] text-slate-500')}>{t.count}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="glass inline-flex shrink-0 rounded-xl p-1">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} title={o.title} aria-label={o.title || o.label} aria-pressed={value === o.value}
          className={cx('flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition', value === o.value ? 'bg-white text-indigo-700 shadow-md shadow-indigo-900/10' : 'text-slate-500 hover:text-slate-800')}>
          {o.icon && <Icon name={o.icon} className="h-4 w-4" />}{o.label}
        </button>
      ))}
    </div>
  )
}

/** Accessible on/off switch with a label and optional count. */
export function Toggle({ checked, onChange, label, count, title }) {
  return (
    <button type="button" role="switch" aria-checked={checked} title={title} onClick={() => onChange(!checked)}
      className="glass inline-flex h-10 shrink-0 items-center gap-2.5 rounded-xl pl-2.5 pr-3 text-sm font-semibold text-slate-700 transition hover:bg-white/80">
      <span className={cx('relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors', checked ? 'bg-gradient-to-r from-indigo-500 to-violet-600 shadow-glow' : 'bg-slate-900/15')}>
        <span className={cx('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
      </span>
      {label}
      {count !== undefined && <span className={cx('rounded-full px-1.5 py-0.5 text-[11px] font-bold', checked ? 'bg-violet-500/15 text-violet-700' : 'bg-slate-900/[0.06] text-slate-500')}>{count}</span>}
    </button>
  )
}

/** Toolbar row for search + filters that stacks nicely on phones. */
export function Toolbar({ children, className }) {
  return <div className={cx('mb-5 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center', className)}>{children}</div>
}

export function StatCard({ label, value, icon, hint, tone = 'indigo' }) {
  return (
    <Card hover className="relative overflow-hidden p-4 sm:p-5">
      <div className={cx('pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-20 blur-2xl', GRAD[tone])} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 truncate text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{value}</p>
          {hint && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
        </div>
        {icon && <IconTile icon={icon} tone={tone} className="hidden min-[400px]:flex" />}
      </div>
    </Card>
  )
}

export function ProgressBar({ value, max, tone = 'indigo' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  const over = max > 0 && value > max
  const c = over ? 'from-rose-500 to-pink-500' : { indigo: 'from-indigo-500 to-violet-500', emerald: 'from-emerald-400 to-teal-500', amber: 'from-amber-400 to-orange-500' }[tone]
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.07]"><div className={cx('h-full rounded-full bg-gradient-to-r transition-all duration-500', c)} style={{ width: `${pct}%` }} /></div>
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
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6">
        {items.map((t) => (
          <div key={t.id} role="status" className="glass-strong animate-slide-up pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-800">
            <span className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white bg-gradient-to-br', t.type === 'error' ? 'from-rose-500 to-pink-600' : t.type === 'success' ? 'from-emerald-400 to-teal-600' : 'from-indigo-500 to-violet-600')}>
              <Icon name={t.type === 'error' ? 'x' : t.type === 'success' ? 'check' : 'bolt'} className="h-3.5 w-3.5" strokeWidth={2.6} />
            </span>
            <span className="pt-0.5">{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)
