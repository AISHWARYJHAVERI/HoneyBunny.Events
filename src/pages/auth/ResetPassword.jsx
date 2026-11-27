import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../../firebase'
import { Button, Field, Input } from '../../components/ui'
import { authErrorMessage } from '../../lib/format'
import AuthShell from './AuthShell'

export default function ResetPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setSent(true)
    } catch (err) {
      if (err?.code === 'auth/user-not-found') setSent(true) // don't reveal whether an account exists
      else setError(authErrorMessage(err))
    } finally { setBusy(false) }
  }

  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a secure link to choose a new password."
      footer={<Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">← Back to sign in</Link>}>
      {sent ? (
        <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-200">
          If an account exists for <b>{email}</b>, a reset link is on its way. Check your inbox (and spam folder).
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Field label="Email address"><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></Field>
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>Send reset link</Button>
        </form>
      )}
    </AuthShell>
  )
}
