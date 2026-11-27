import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, collectionGroup, doc, getDocs, query, serverTimestamp, where, writeBatch } from 'firebase/firestore'
import { sendEmailVerification } from 'firebase/auth'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import { Logo } from '../components/Layout'
import { Badge, Button, Card, Field, Input, Select, Spinner, useToast } from '../components/ui'
import { CURRENCIES, ROLES } from '../lib/schema'
import { logActivity } from '../lib/db'

export default function Onboarding() {
  const { user, name, org, profile, refreshUser, logout } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [orgName, setOrgName] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [busy, setBusy] = useState(false)
  const [invites, setInvites] = useState(null)
  const [accepting, setAccepting] = useState(null)
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(null)
  const verified = !!user?.emailVerified
  const email = (user?.email || '').toLowerCase()

  // Navigate once the newly created/joined org is live in the auth context.
  useEffect(() => { if (pending && org?.id === pending) nav('/') }, [pending, org?.id, nav])

  useEffect(() => {
    if (!verified) { setInvites([]); return }
    let alive = true
    getDocs(query(collectionGroup(db, 'invites'), where('email', '==', email)))
      .then((s) => { if (alive) setInvites(s.docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data() })).filter((i) => !profile?.orgs?.[i.orgId])) })
      .catch((e) => { console.error(e); if (alive) setInvites([]) })
    return () => { alive = false }
  }, [verified, email, profile?.orgs])

  const createOrg = async (e) => {
    e.preventDefault()
    const n = orgName.trim()
    if (n.length < 2) return toast.error('Organization name must be at least 2 characters')
    setBusy(true)
    try {
      const orgRef = doc(collection(db, 'orgs'))
      const batch = writeBatch(db)
      batch.set(orgRef, { name: n.slice(0, 100), ownerId: user.uid, currency, createdAt: serverTimestamp() })
      batch.set(doc(db, 'orgs', orgRef.id, 'members', user.uid), { uid: user.uid, email, displayName: name.slice(0, 100), role: 'admin', joinedAt: serverTimestamp() })
      batch.set(doc(db, 'users', user.uid), { orgs: { [orgRef.id]: n.slice(0, 100) }, activeOrgId: orgRef.id, updatedAt: serverTimestamp() }, { merge: true })
      await batch.commit()
      toast.success(`Welcome to ${n}!`)
      setPending(orgRef.id)
    } catch (err) { toast.error(err); setBusy(false) }
  }

  const accept = async (inv) => {
    setAccepting(inv.id)
    try {
      const batch = writeBatch(db)
      batch.set(doc(db, 'orgs', inv.orgId, 'members', user.uid), { uid: user.uid, email, displayName: name.slice(0, 100), role: inv.role, joinedAt: serverTimestamp() })
      batch.delete(inv.ref)
      batch.set(doc(db, 'users', user.uid), { orgs: { [inv.orgId]: (inv.orgName || 'Organization').slice(0, 100) }, activeOrgId: inv.orgId, updatedAt: serverTimestamp() }, { merge: true })
      await batch.commit()
      logActivity({ orgId: inv.orgId, uid: user.uid, name }, 'joined', 'members', user.uid, name)
      toast.success(`You joined ${inv.orgName}`)
      setPending(inv.orgId)
    } catch (err) { toast.error(err); setAccepting(null) }
  }

  const decline = async (inv) => {
    try {
      const batch = writeBatch(db); batch.delete(inv.ref); await batch.commit()
      setInvites((l) => l.filter((i) => i.id !== inv.id || i.orgId !== inv.orgId))
    } catch (err) { toast.error(err) }
  }

  return (
    <div className="min-h-full bg-gradient-to-b from-indigo-50/60 to-slate-50">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-6">
        <Logo />
        <div className="flex items-center gap-2">
          {org && <Button variant="ghost" onClick={() => nav('/')}>Back to {org.name}</Button>}
          <Button variant="ghost" icon="logout" onClick={logout}>Sign out</Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 pb-16">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Hi {name.split(' ')[0]} 👋</h1>
        <p className="mt-1 text-slate-500">Create a new organization for your team, or join one you’ve been invited to.</p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Card className="p-6">
            <h2 className="font-semibold text-slate-900">Create an organization</h2>
            <p className="mt-1 text-sm text-slate-500">You’ll be the admin and can invite your team.</p>
            <form onSubmit={createOrg} className="mt-5 space-y-4">
              <Field label="Organization name"><Input value={orgName} onChange={(e) => setOrgName(e.target.value)} maxLength={100} placeholder="Acme Events Co." required /></Field>
              <Field label="Currency"><Select value={currency} onChange={(e) => setCurrency(e.target.value)} options={CURRENCIES} /></Field>
              <Button type="submit" className="w-full" loading={busy}>Create organization</Button>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold text-slate-900">Pending invitations</h2>
            <p className="mt-1 text-sm text-slate-500">Invitations sent to <b>{email}</b>.</p>
            <div className="mt-5">
              {!verified ? (
                <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
                  <p>To protect your team, verify your email before accepting invitations.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" disabled={sent} onClick={async () => { try { await sendEmailVerification(user); setSent(true); toast.success('Verification email sent') } catch (e) { toast.error(e) } }}>{sent ? 'Email sent' : 'Send verification email'}</Button>
                    <Button size="sm" variant="soft" onClick={async () => { await refreshUser(); if (!user.emailVerified) toast.info('Not verified yet — click the link in your email first') }}>I’ve verified</Button>
                  </div>
                </div>
              ) : invites === null ? (
                <div className="flex justify-center py-6 text-slate-400"><Spinner /></div>
              ) : invites.length === 0 ? (
                <p className="rounded-2xl bg-white/50 p-4 text-center text-sm text-slate-500">No pending invitations.</p>
              ) : (
                <ul className="space-y-3">
                  {invites.map((inv) => (
                    <li key={`${inv.orgId}-${inv.id}`} className="rounded-2xl border border-white/80 bg-white/60 p-3.5 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{inv.orgName}</p>
                          <p className="text-xs text-slate-500">Invited by {inv.invitedByName || 'an admin'}</p>
                        </div>
                        <Badge color="indigo">{ROLES.find((r) => r.value === inv.role)?.label}</Badge>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" loading={accepting === inv.id} onClick={() => accept(inv)}>Accept</Button>
                        <Button size="sm" variant="ghost" onClick={() => decline(inv)}>Decline</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  )
}
