import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth } from '../../firebase'
import { db } from '../../store'
import { Button, Field, Input } from '../../components/ui'
import { authErrorMessage } from '../../lib/format'
import AuthShell from './AuthShell'

function strength(p) {
  let s = 0
  if (p.length >= 8) s++
  if (p.length >= 12) s++
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++
  if (/\d/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return Math.min(4, s)
}

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const st = strength(form.password)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const name = form.name.trim()
    if (name.length < 2) return setError('Please enter your full name.')
    if (form.password.length < 8) return setError('Password must be at least 8 characters.')
    if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) return setError('Password must include letters and numbers.')
    if (form.password !== form.confirm) return setError('Passwords do not match.')
    setBusy(true)
    try {
      const { user } = await createUserWithEmailAndPassword(auth, form.email.trim().toLowerCase(), form.password)
      await updateProfile(user, { displayName: name.slice(0, 100) })
      await setDoc(doc(db, 'users', user.uid), { email: user.email.toLowerCase(), displayName: name.slice(0, 100), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true })
      sendEmailVerification(user).catch(() => {})
    } catch (err) {
      setError(authErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Start managing your events in minutes."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name"><Input autoComplete="name" required maxLength={100} value={form.name} onChange={set('name')} placeholder="Jane Cooper" /></Field>
        <Field label="Work email"><Input type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="you@company.com" /></Field>
        <Field label="Password">
          <Input type="password" autoComplete="new-password" required value={form.password} onChange={set('password')} placeholder="At least 8 characters" />
          {form.password && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < st ? ['bg-rose-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500'][st - 1] : 'bg-slate-200'}`} />)}</div>
              <span className="text-xs text-slate-500">{['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][st]}</span>
            </div>
          )}
        </Field>
        <Field label="Confirm password"><Input type="password" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} /></Field>
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create account</Button>
      </form>
    </AuthShell>
  )
}
