import { useState } from 'react'
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import { logActivity, useCollection } from '../lib/db'
import { can, ROLES } from '../lib/schema'
import { isEmail, timeAgo } from '../lib/format'
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, PageHeader, PageLoader, Select, useToast } from '../components/ui'
import { useNavigate } from 'react-router-dom'

export default function Team() {
  const { orgId, org, role, ctx, user, name } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const isAdmin = can(role, 'admin')
  const members = useCollection(orgId, 'members', { queryOrder: 'joinedAt', order: 'joinedAt', dir: 'asc' })
  const invites = useCollection(orgId, 'invites', { enabled: isAdmin })
  const [email, setEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('member')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)

  if (members.loading) return <PageLoader />

  const invite = async (e) => {
    e.preventDefault()
    const em = email.trim().toLowerCase()
    if (!isEmail(em)) return toast.error('Enter a valid email address')
    if (members.data.some((m) => m.email === em)) return toast.error('That person is already a member')
    setBusy(true)
    try {
      await setDoc(doc(db, 'orgs', orgId, 'invites', em), {
        email: em, role: inviteRole, orgId, orgName: org.name, invitedBy: user.uid, invitedByName: name.slice(0, 100), createdAt: serverTimestamp(),
      })
      logActivity(ctx, 'invited', 'members', em, `${em} as ${inviteRole}`)
      toast.success(`Invitation created — ask ${em} to sign up with this email`)
      setEmail('')
    } catch (err) { toast.error(err) } finally { setBusy(false) }
  }

  const changeRole = async (m, r) => {
    try {
      await updateDoc(doc(db, 'orgs', orgId, 'members', m.id), { role: r })
      logActivity(ctx, 'role_changed', 'members', m.id, `${m.displayName || m.email} → ${r}`)
      toast.success('Role updated')
    } catch (err) { toast.error(err) }
  }

  const appUrl = window.location.origin

  return (
    <div>
      <PageHeader title="Team" subtitle={`${members.data.length} member${members.data.length === 1 ? '' : 's'} in ${org.name}`} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-900/[0.06] px-5 py-4"><h2 className="font-semibold text-slate-900">Members</h2></div>
            <ul className="divide-y divide-slate-900/[0.06]">
              {members.data.map((m) => {
                const isOwner = m.id === org.ownerId
                const isMe = m.id === user.uid
                return (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <Avatar name={m.displayName || m.email} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900">{m.displayName || m.email} {isMe && <span className="font-normal text-slate-400">(you)</span>}</p>
                      <p className="truncate text-xs text-slate-500">{m.email} · joined {timeAgo(m.joinedAt)}</p>
                    </div>
                    {isOwner && <Badge color="violet">Owner</Badge>}
                    {isAdmin && !isOwner ? (
                      <Select value={m.role} onChange={(e) => changeRole(m, e.target.value)} options={ROLES} className="sm:!w-32" aria-label="Role" />
                    ) : <Badge color="indigo">{ROLES.find((r) => r.value === m.role)?.label}</Badge>}
                    {!isOwner && (isAdmin || isMe) && (
                      <Button variant="ghost" size="sm" className="!text-rose-600 hover:!bg-rose-50"
                        onClick={() => setConfirm({ m, self: isMe })}>{isMe ? 'Leave' : 'Remove'}</Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>

          {isAdmin && (
            <Card className="overflow-hidden">
              <div className="border-b border-slate-900/[0.06] px-5 py-4"><h2 className="font-semibold text-slate-900">Pending invitations</h2></div>
              {invites.data.length === 0 ? <EmptyState icon="mail" title="No pending invitations" /> : (
                <ul className="divide-y divide-slate-900/[0.06]">
                  {invites.data.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{i.email}</p>
                        <p className="text-xs text-slate-500">Invited {timeAgo(i.createdAt)} by {i.invitedByName}</p>
                      </div>
                      <Badge>{ROLES.find((r) => r.value === i.role)?.label}</Badge>
                      <Button variant="ghost" size="sm" onClick={async () => { try { await deleteDoc(doc(db, 'orgs', orgId, 'invites', i.id)); toast.success('Invitation revoked') } catch (e) { toast.error(e) } }}>Revoke</Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {isAdmin ? (
            <Card className="p-5">
              <h2 className="font-semibold text-slate-900">Invite a teammate</h2>
              <p className="mt-1 text-sm text-slate-500">They’ll sign up (or sign in) at <span className="font-medium text-slate-700">{appUrl.replace(/^https?:\/\//, '')}</span> with this email, verify it, and accept the invite.</p>
              <form onSubmit={invite} className="mt-4 space-y-4">
                <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@company.com" required /></Field>
                <Field label="Role"><Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} options={ROLES} /></Field>
                <Button type="submit" className="w-full" loading={busy} icon="mail">Create invitation</Button>
              </form>
              <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => { navigator.clipboard?.writeText(`${appUrl}/signup`); toast.success('Sign-up link copied') }}>Copy sign-up link</Button>
            </Card>
          ) : (
            <Card className="p-5 text-sm text-slate-600">Only admins can invite teammates or change roles.</Card>
          )}
          <Card className="p-5">
            <h2 className="font-semibold text-slate-900">Roles & permissions</h2>
            <ul className="mt-3 space-y-3">
              {ROLES.map((r) => (
                <li key={r.value}><p className="text-sm font-medium text-slate-800">{r.label}</p><p className="text-xs text-slate-500">{r.description}</p></li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)}
        title={confirm?.self ? `Leave ${org.name}?` : 'Remove member?'}
        message={confirm?.self ? 'You will lose access to this organization until an admin invites you again.' : `${confirm?.m.displayName || confirm?.m.email} will immediately lose access to ${org.name}.`}
        confirmLabel={confirm?.self ? 'Leave' : 'Remove'}
        onConfirm={async () => {
          const m = confirm.m
          if (!confirm.self) logActivity(ctx, 'removed', 'members', m.id, m.displayName || m.email)
          await deleteDoc(doc(db, 'orgs', orgId, 'members', m.id))
          toast.success(confirm.self ? `You left ${org.name}` : 'Member removed')
          if (confirm.self) nav('/onboarding')
        }} />
    </div>
  )
}
