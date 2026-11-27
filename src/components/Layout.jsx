import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { sendEmailVerification } from 'firebase/auth'
import { useAuth } from '../context/AuthContext'
import { ROLES } from '../lib/schema'
import Icon from './Icon'
import { Avatar, cx, useToast } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/events', label: 'Events', icon: 'ticket' },
  { to: '/calendar', label: 'Calendar', icon: 'calendar' },
  { to: '/pipeline', label: 'Pipeline', icon: 'funnel' },
  { to: '/contacts', label: 'Contacts', icon: 'users' },
  { to: '/vendors', label: 'Vendors', icon: 'briefcase' },
  { to: '/tasks', label: 'Tasks', icon: 'checkCircle' },
]
const NAV2 = [
  { to: '/team', label: 'Team', icon: 'user' },
  { to: '/settings', label: 'Settings', icon: 'cog' },
]

export function Logo({ className }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shadow-sm">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round"><path d="M6 7h12M6 12h8M6 17h12" /></svg>
      </div>
      <span className="text-[15px] font-bold tracking-tight">EventFlow</span>
    </div>
  )
}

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
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2.5 rounded-lg bg-white/5 px-2.5 py-2 text-left ring-1 ring-white/10 transition hover:bg-white/10">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-500/20 text-xs font-bold text-indigo-200">{org?.name?.[0]?.toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-white">{org?.name}</span>
          <span className="block text-[11px] text-slate-400">{ROLES.find((r) => r.value === role)?.label}</span>
        </span>
        <Icon name="chevronDown" className="h-4 w-4 text-slate-400" />
      </button>
      {open && (
        <div className="animate-fade-in absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-lg bg-white py-1 shadow-xl ring-1 ring-slate-200">
          <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Organizations</p>
          {orgs.map(([id, name]) => (
            <button key={id} type="button" onClick={async () => { setOpen(false); if (id !== org?.id) { try { await switchOrg(id); nav('/') } catch (e) { toast.error(e) } } }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
              <span className="truncate">{name}</span>
              {id === org?.id && <Icon name="check" className="h-4 w-4 text-indigo-600" strokeWidth={2.5} />}
            </button>
          ))}
          <div className="my-1 border-t border-slate-100" />
          <Link to="/onboarding" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-indigo-600 hover:bg-slate-50">
            <Icon name="plus" className="h-4 w-4" /> Create or join organization
          </Link>
        </div>
      )}
    </div>
  )
}

function Sidebar({ onNavigate }) {
  const { name, user, logout } = useAuth()
  const link = ({ isActive }) => cx('group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
    isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white')
  return (
    <div className="flex h-full flex-col bg-slate-900 px-3 pb-3 pt-4 text-white">
      <Logo className="mb-5 px-2" />
      <OrgSwitcher />
      <nav className="scroll-thin mt-5 flex-1 space-y-0.5 overflow-y-auto">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={link} onClick={onNavigate}>
            <Icon name={n.icon} className="h-5 w-5" />{n.label}
          </NavLink>
        ))}
        <p className="px-3 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Workspace</p>
        {NAV2.map((n) => (
          <NavLink key={n.to} to={n.to} className={link} onClick={onNavigate}>
            <Icon name={n.icon} className="h-5 w-5" />{n.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-3 flex items-center gap-3 rounded-lg px-2 py-2">
        <Avatar name={name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
        </div>
        <button type="button" onClick={logout} title="Sign out" aria-label="Sign out" className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white">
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
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 sm:px-8">
      <span>Please verify <b>{user.email}</b> to secure your account and accept team invitations.</span>
      <span className="flex gap-3">
        <button type="button" disabled={sent} className="font-semibold underline disabled:no-underline disabled:opacity-60"
          onClick={async () => { try { await sendEmailVerification(user); setSent(true); toast.success('Verification email sent') } catch (e) { toast.error(e) } }}>
          {sent ? 'Email sent' : 'Resend email'}
        </button>
        <button type="button" className="font-semibold underline" onClick={async () => { await refreshUser(); toast.info(auth_ok(user) ? 'Email verified' : 'Not verified yet') }}>I've verified</button>
      </span>
    </div>
  )
}
const auth_ok = (u) => !!u?.emailVerified

export default function Layout() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="min-h-full">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block"><Sidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setOpen(false)} />
          <div className="animate-fade-in absolute inset-y-0 left-0 w-72"><Sidebar onNavigate={() => setOpen(false)} /></div>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100" aria-label="Open menu"><Icon name="menu" className="h-6 w-6" /></button>
          <Logo />
        </header>
        <VerifyBanner />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><Outlet /></main>
      </div>
    </div>
  )
}
