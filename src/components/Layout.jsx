import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { sendEmailVerification } from 'firebase/auth'
import { useAuth } from '../context/AuthContext'
import { ROLES } from '../lib/schema'
import Icon from './Icon'
import { Avatar, cx, useToast } from './ui'
import { Logo } from './Logo'

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/events', label: 'Events', icon: 'ticket' },
  { to: '/calendar', label: 'Calendar', icon: 'calendar' },
  { to: '/logistics', label: 'Logistics', icon: 'truck' },
  { to: '/pipeline', label: 'Pipeline', icon: 'funnel' },
  { to: '/contacts', label: 'Contacts', icon: 'users' },
  { to: '/vendors', label: 'Vendors', icon: 'briefcase' },
  { to: '/tasks', label: 'Tasks', icon: 'checkCircle' },
]
const NAV2 = [
  { to: '/team', label: 'Team', icon: 'user' },
  { to: '/settings', label: 'Settings', icon: 'cog' },
]
const BOTTOM = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/events', label: 'Events', icon: 'ticket' },
  { to: '/logistics', label: 'Logistics', icon: 'truck' },
  { to: '/tasks', label: 'Tasks', icon: 'checkCircle' },
]


function OrgSwitcher() {
  const { org, profile, role, switchOrg } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const nav = useNavigate()
  const toast = useToast()
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const orgs = Object.entries(profile?.orgs || {})
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-2xl border border-white/80 bg-white/55 px-3 py-2.5 text-left shadow-sm transition hover:bg-white/85">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 text-sm font-bold text-white shadow-md">{org?.name?.[0]?.toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-slate-900">{org?.name}</span>
          <span className="block text-[11px] font-medium text-slate-500">{ROLES.find((r) => r.value === role)?.label} workspace</span>
        </span>
        <Icon name="chevronDown" className={cx('h-4 w-4 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="glass-strong animate-fade-in absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-2xl p-1.5">
          <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Organizations</p>
          {orgs.map(([id, name]) => (
            <button key={id} type="button" onClick={async () => { setOpen(false); if (id !== org?.id) { try { await switchOrg(id); nav('/') } catch (e) { toast.error(e) } } }}
              className={cx('flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-indigo-500/10', id === org?.id ? 'font-semibold text-indigo-700' : 'text-slate-700')}>
              <span className="truncate">{name}</span>
              {id === org?.id && <Icon name="check" className="h-4 w-4 text-indigo-600" strokeWidth={2.5} />}
            </button>
          ))}
          <div className="my-1 border-t border-slate-900/[0.06]" />
          <Link to="/onboarding" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-500/10">
            <Icon name="plus" className="h-4 w-4" strokeWidth={2.2} /> Create or join organization
          </Link>
        </div>
      )}
    </div>
  )
}

function NavItem({ n, onNavigate }) {
  return (
    <NavLink to={n.to} end={n.end} onClick={onNavigate}
      className={({ isActive }) => cx('group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all',
        isActive ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-glow' : 'text-slate-600 hover:bg-white/70 hover:text-slate-900')}>
      {({ isActive }) => (
        <>
          <Icon name={n.icon} className={cx('h-5 w-5 transition', isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500')} />
          {n.label}
        </>
      )}
    </NavLink>
  )
}

function Sidebar({ onNavigate, onClose }) {
  const { name, user, logout } = useAuth()
  return (
    <div className="glass-strong flex h-full flex-col rounded-none px-3.5 pb-3.5 pt-5 lg:rounded-3xl">
      <div className="mb-5 flex items-center justify-between px-1.5">
        <Logo />
        {onClose && <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-white/70"><Icon name="x" className="h-5 w-5" /></button>}
      </div>
      <OrgSwitcher />
      <nav className="scroll-thin -mx-1 mt-5 flex-1 space-y-1 overflow-y-auto px-1">
        {NAV.map((n) => <NavItem key={n.to} n={n} onNavigate={onNavigate} />)}
        <p className="px-3 pb-1 pt-5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Workspace</p>
        {NAV2.map((n) => <NavItem key={n.to} n={n} onNavigate={onNavigate} />)}
      </nav>
      <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/50 p-2.5">
        <Avatar name={name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-900">{name}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
        </div>
        <button type="button" onClick={logout} title="Sign out" aria-label="Sign out" className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-600">
          <Icon name="logout" className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  )
}

function VerifyBanner() {
  const { user, refreshUser } = useAuth()
  const toast = useToast()
  const [sent, setSent] = useState(false)
  if (!user || user.emailVerified) return null
  return (
    <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 rounded-2xl border border-amber-300/60 bg-amber-100/60 px-4 py-3 text-sm text-amber-900 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-start gap-2.5">
          <Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Verify <b className="break-all">{user.email}</b> to secure your account and accept team invitations.</span>
        </span>
        <span className="flex shrink-0 gap-2 pl-6 sm:pl-0">
          <button type="button" disabled={sent} className="rounded-lg bg-white/70 px-3 py-1.5 text-xs font-bold shadow-sm hover:bg-white disabled:opacity-60"
            onClick={async () => { try { await sendEmailVerification(user); setSent(true); toast.success('Verification email sent') } catch (e) { toast.error(e) } }}>
            {sent ? 'Email sent' : 'Resend email'}
          </button>
          <button type="button" className="rounded-lg px-3 py-1.5 text-xs font-bold hover:bg-white/50" onClick={async () => { await refreshUser(); toast.info(user.emailVerified ? 'Email verified' : 'Not verified yet') }}>I’ve verified</button>
        </span>
      </div>
    </div>
  )
}

function BottomNav({ onMore }) {
  return (
    <nav className="glass-strong fixed inset-x-3 bottom-3 z-40 flex items-stretch justify-around rounded-2xl px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden" aria-label="Primary">
      {BOTTOM.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end}
          className={({ isActive }) => cx('flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition', isActive ? 'text-indigo-700' : 'text-slate-500')}>
          {({ isActive }) => (
            <>
              <span className={cx('flex h-8 w-12 items-center justify-center rounded-full transition', isActive && 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-glow')}>
                <Icon name={n.icon} className="h-5 w-5" />
              </span>
              {n.label}
            </>
          )}
        </NavLink>
      ))}
      <button type="button" onClick={onMore} className="flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-slate-500">
        <span className="flex h-8 w-12 items-center justify-center rounded-full"><Icon name="menu" className="h-5 w-5" /></span>
        More
      </button>
    </nav>
  )
}

// Once the app is open and idle, quietly download the main pages so navigating feels instant.
const PREFETCH = [
  () => import('../pages/Dashboard'), () => import('../pages/Events'), () => import('../pages/EventDetail'),
  () => import('../pages/Logistics'), () => import('../pages/Tasks'), () => import('../pages/Calendar'),
  () => import('../pages/Pipeline'), () => import('../pages/Contacts'), () => import('../pages/Vendors'),
]
function usePrefetchPages() {
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500))
    const cancel = window.cancelIdleCallback || clearTimeout
    const h = idle(() => PREFETCH.forEach((load, i) => setTimeout(() => load().catch(() => {}), i * 150)))
    return () => cancel(h)
  }, [])
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  usePrefetchPages()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div className="min-h-full">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 p-3 lg:block"><Sidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="animate-fade-in absolute inset-0 bg-slate-950/35 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="animate-slide-in absolute inset-y-0 left-0 w-[86%] max-w-xs"><Sidebar onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} /></div>
        </div>
      )}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 px-3 pt-3 lg:hidden">
          <div className="glass flex items-center justify-between rounded-2xl px-3 py-2">
            <button type="button" onClick={() => setOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:bg-white/70" aria-label="Open menu"><Icon name="menu" className="h-6 w-6" /></button>
            <Logo />
            <Link to="/settings" aria-label="Settings" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-white/70"><Icon name="cog" className="h-5.5 w-5.5" /></Link>
          </div>
        </header>
        <VerifyBanner />
        <main className="mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8"><Outlet /></main>
      </div>
      <BottomNav onMore={() => setOpen(true)} />
    </div>
  )
}
