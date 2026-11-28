import { useState } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential, sendEmailVerification, updatePassword, updateProfile } from 'firebase/auth'
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { auth } from '../firebase'
import { db } from '../store'
import { useAuth } from '../context/AuthContext'
import { logActivity, useCollection } from '../lib/db'
import { can, CURRENCIES, ROLES } from '../lib/schema'
import { authErrorMessage, timeAgo } from '../lib/format'
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Tabs, useToast } from '../components/ui'
import Icon from '../components/Icon'

export default function Settings() {
  const { role } = useAuth()
  const [tab, setTab] = useState('profile')
  const tabs = [
    { value: 'profile', label: 'Profile' },
    { value: 'security', label: 'Security' },
    { value: 'organization', label: 'Organization' },
    ...(can(role, 'audit') ? [{ value: 'activity', label: 'Audit log' }] : []),
  ]
  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile, security and workspace" />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div className="max-w-3xl">
        {tab === 'profile' && <Profile />}
        {tab === 'security' && <Security />}
        {tab === 'organization' && <Organization />}
        {tab === 'activity' && <Activity />}
      </div>
    </div>
  )
}

function Profile() {
  const { user, name, orgId, role } = useAuth()
  const toast = useToast()
  const [n, setN] = useState(name)
  const [busy, setBusy] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    const v = n.trim().slice(0, 100)
    if (v.length < 2) return toast.error('Name must be at least 2 characters')
    setBusy(true)
    try {
      await updateProfile(auth.currentUser, { displayName: v })
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', user.uid), { displayName: v, updatedAt: serverTimestamp() })
      if (orgId) batch.update(doc(db, 'orgs', orgId, 'members', user.uid), { displayName: v })
      await batch.commit()
      toast.success('Profile updated')
    } catch (err) { toast.error(err) } finally { setBusy(false) }
  }
  return (
    <Card className="p-6">
      <h2 className="font-semibold text-slate-900">Your profile</h2>
      <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Display name"><Input value={n} onChange={(e) => setN(e.target.value)} maxLength={100} /></Field>
        <Field label="Email" hint="Contact an admin to change your sign-in email."><Input value={user.email} disabled /></Field>
        <Field label="Role in this organization"><Input value={ROLES.find((r) => r.value === role)?.label || ''} disabled /></Field>
        <div className="flex items-end"><Button type="submit" loading={busy}>Save changes</Button></div>
      </form>
    </Card>
  )
}

function Security() {
  const { user, refreshUser } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ current: '', next: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const change = async (e) => {
    e.preventDefault(); setErr('')
    if (f.next.length < 8 || !/[A-Za-z]/.test(f.next) || !/\d/.test(f.next)) return setErr('New password must be 8+ characters with letters and numbers.')
    if (f.next !== f.confirm) return setErr('New passwords do not match.')
    setBusy(true)
    try {
      await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(user.email, f.current))
      await updatePassword(auth.currentUser, f.next)
      setF({ current: '', next: '', confirm: '' })
      toast.success('Password changed')
    } catch (e2) { setErr(authErrorMessage(e2)) } finally { setBusy(false) }
  }
  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">Email verification</h2>
            <p className="mt-1 text-sm text-slate-500">{user.email}</p>
          </div>
          {user.emailVerified ? <Badge color="emerald" dot>Verified</Badge> : <Badge color="amber" dot>Not verified</Badge>}
        </div>
        {!user.emailVerified && (
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="secondary" onClick={async () => { try { await sendEmailVerification(auth.currentUser); toast.success('Verification email sent') } catch (e) { toast.error(e) } }}>Send verification email</Button>
            <Button size="sm" variant="ghost" onClick={refreshUser}>Refresh status</Button>
          </div>
        )}
      </Card>
      <Card className="p-6">
        <h2 className="font-semibold text-slate-900">Change password</h2>
        <form onSubmit={change} className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Current password" className="sm:col-span-2"><Input type="password" autoComplete="current-password" value={f.current} onChange={set('current')} required /></Field>
          <Field label="New password"><Input type="password" autoComplete="new-password" value={f.next} onChange={set('next')} required /></Field>
          <Field label="Confirm new password"><Input type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} required /></Field>
          {err && <p className="sm:col-span-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{err}</p>}
          <div><Button type="submit" loading={busy}>Update password</Button></div>
        </form>
      </Card>
      <Card className="flex items-start gap-3 p-6">
        <Icon name="shield" className="mt-0.5 h-5 w-5 text-indigo-600" />
        <div className="text-sm text-slate-600">
          <p className="font-medium text-slate-900">How your data is protected</p>
          <p className="mt-1">Each organization’s data is isolated and enforced server-side by Firestore Security Rules. Only members can read it, roles control who can edit or delete, and every change is recorded in an append-only audit log.</p>
        </div>
      </Card>
    </div>
  )
}

function Organization() {
  const { org, role, ctx } = useAuth()
  const toast = useToast()
  const admin = can(role, 'admin')
  const [name, setName] = useState(org.name)
  const [currency, setCurrency] = useState(org.currency || 'USD')
  const [countryCode, setCountryCode] = useState(org.countryCode || '')
  const [busy, setBusy] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    const n = name.trim().slice(0, 100)
    if (n.length < 2) return toast.error('Name must be at least 2 characters')
    setBusy(true)
    try {
      const cc = countryCode.replace(/\D/g, '').slice(0, 4)
      await updateDoc(doc(db, 'orgs', org.id), { name: n, currency, countryCode: cc })
      await updateDoc(doc(db, 'users', ctx.uid), { [`orgs.${org.id}`]: n, updatedAt: serverTimestamp() })
      logActivity(ctx, 'settings', 'orgs', org.id, `name: ${n}, currency: ${currency}, country code: +${cc || '—'}`)
      toast.success('Organization updated')
    } catch (err) { toast.error(err) } finally { setBusy(false) }
  }
  return (
    <Card className="p-6">
      <h2 className="font-semibold text-slate-900">Organization</h2>
      {!admin && <p className="mt-1 text-sm text-slate-500">Only admins can change organization settings.</p>}
      <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Organization name"><Input value={name} onChange={(e) => setName(e.target.value)} disabled={!admin} maxLength={100} /></Field>
        <Field label="Currency"><Select value={currency} onChange={(e) => setCurrency(e.target.value)} options={CURRENCIES} disabled={!admin} /></Field>
        <Field label="Default country code" hint="Used for WhatsApp when a phone number is saved without one, e.g. 91 for India, 1 for USA.">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-sm font-semibold text-slate-500">+</span>
            <Input inputMode="numeric" value={countryCode} onChange={(e) => setCountryCode(e.target.value.replace(/\D/g, '').slice(0, 4))} disabled={!admin} placeholder="91" className="pl-7" />
          </div>
        </Field>
        <Field label="Organization ID" hint="Used by support"><Input value={org.id} disabled /></Field>
        {admin && <div className="flex items-end"><Button type="submit" loading={busy}>Save changes</Button></div>}
      </form>
    </Card>
  )
}

function Activity() {
  const { orgId } = useAuth()
  const { data, loading } = useCollection(orgId, 'activity', { max: 200 })
  const icon = { messaged: 'phone', created: 'plus', updated: 'pencil', deleted: 'trash', invited: 'mail', joined: 'user', removed: 'x', role_changed: 'shield', settings: 'cog' }
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-slate-900/[0.06] px-5 py-4">
        <h2 className="font-semibold text-slate-900">Audit log</h2>
        <p className="text-xs text-slate-500">Last 200 actions. Entries are append-only and cannot be edited or deleted.</p>
      </div>
      {loading ? <p className="p-6 text-sm text-slate-500">Loading…</p> : data.length === 0 ? <EmptyState icon="bolt" title="No activity yet" /> : (
        <ul className="divide-y divide-slate-900/[0.06]">
          {data.map((a) => (
            <li key={a.id} className="flex gap-3 px-5 py-3 text-sm">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md"><Icon name={icon[a.action] || 'bolt'} className="h-3.5 w-3.5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-slate-700"><b className="font-medium text-slate-900">{a.actorName}</b> {a.action.replace('_', ' ')} <span className="text-slate-500">{a.entity}</span> <span className="font-medium text-slate-900">{a.label}</span></p>
                <p className="text-xs text-slate-400">{timeAgo(a.createdAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
