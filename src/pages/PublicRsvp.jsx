import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { Logo } from '../components/Layout'
import { Button, Field, Input, Select, Spinner, Textarea, cx } from '../components/ui'
import Icon from '../components/Icon'
import { ARRIVAL_MODES } from '../lib/schema'
import { fmtDateTime } from '../lib/format'

const CHOICES = [
  { value: 'yes', label: 'Yes, I’ll be there', icon: 'checkCircle', tone: 'from-emerald-400 to-teal-600' },
  { value: 'maybe', label: 'Maybe', icon: 'clock', tone: 'from-amber-400 to-orange-500' },
  { value: 'no', label: 'Can’t make it', icon: 'x', tone: 'from-rose-500 to-pink-600' },
]

/** Public page a guest opens from their personal link: /rsvp/:orgId/:token */
export default function PublicRsvp() {
  const { orgId, token } = useParams()
  const [inv, setInv] = useState(undefined)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token || '')) { setInv(null); return }
    getDoc(doc(db, 'orgs', orgId, 'rsvp', token)).then((s) => {
      if (!s.exists()) { setInv(null); return }
      const d = s.data()
      setInv(d)
      setForm({
        rsvp: d.rsvp && d.rsvp !== 'pending' ? d.rsvp : '', plusOnes: d.plusOnes || 0, dietary: d.dietary || '', message: d.message || '',
        arrivalDate: d.arrivalDate || '', arrivalTime: d.arrivalTime || '', arrivalMode: d.arrivalMode || '', travelNumber: d.travelNumber || '', pickupRequired: !!d.pickupRequired,
      })
      if (d.respondedAt) setDone(true)
    }).catch(() => setInv(null))
  }, [orgId, token])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.rsvp) return setError('Please choose a response.')
    setError(''); setBusy(true)
    try {
      const attending = form.rsvp !== 'no'
      await updateDoc(doc(db, 'orgs', orgId, 'rsvp', token), {
        rsvp: form.rsvp,
        plusOnes: attending ? Math.max(0, Math.min(20, Number(form.plusOnes) || 0)) : 0,
        dietary: attending ? form.dietary.trim().slice(0, 500) : '',
        message: form.message.trim().slice(0, 1000),
        arrivalDate: attending ? form.arrivalDate : '', arrivalTime: attending ? form.arrivalTime : '',
        arrivalMode: attending ? form.arrivalMode : '', travelNumber: attending ? form.travelNumber.trim().slice(0, 100) : '',
        pickupRequired: attending && form.pickupRequired,
        respondedAt: serverTimestamp(),
      })
      setDone(true)
    } catch {
      setError('Could not save your response. Please check your connection and try again.')
    } finally { setBusy(false) }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-8 sm:py-14">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex justify-center"><Logo /></div>
        {inv === undefined ? (
          <div className="glass-strong flex flex-col items-center gap-3 rounded-3xl p-10 text-slate-500"><Spinner className="h-6 w-6 text-indigo-600" /><p className="text-sm">Loading your invitation…</p></div>
        ) : inv === null ? (
          <div className="glass-strong rounded-3xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600"><Icon name="link" className="h-6 w-6" /></div>
            <h1 className="text-lg font-bold text-slate-900">This invitation link isn’t valid</h1>
            <p className="mt-1 text-sm text-slate-500">It may have been mistyped or removed. Please ask the organiser for a new link.</p>
          </div>
        ) : (
          <div className="glass-strong overflow-hidden rounded-3xl">
            <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-7 text-white">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
              <p className="relative text-xs font-bold uppercase tracking-wider text-indigo-100">{inv.orgName ? `${inv.orgName} invites you` : 'You’re invited'}</p>
              <h1 className="relative mt-1 text-2xl font-extrabold leading-tight">{inv.eventName}</h1>
              <div className="relative mt-4 space-y-1.5 text-sm text-indigo-50">
                {inv.eventDate && <p className="flex items-center gap-2"><Icon name="calendar" className="h-4 w-4" />{fmtDateTime(inv.eventDate)}</p>}
                {(inv.venue || inv.address) && <p className="flex items-start gap-2"><Icon name="mapPin" className="mt-0.5 h-4 w-4 shrink-0" />{[inv.venue, inv.address].filter(Boolean).join(', ')}</p>}
              </div>
            </div>

            {done ? (
              <div className="p-6 text-center sm:p-8">
                <div className={cx('mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg', CHOICES.find((c) => c.value === form.rsvp)?.tone || 'from-indigo-500 to-violet-600')}>
                  <Icon name={form.rsvp === 'no' ? 'x' : 'check'} className="h-7 w-7" strokeWidth={2.5} />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Thank you, {inv.guestName?.split(' ')[0] || 'there'}!</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {form.rsvp === 'yes' ? 'Your attendance is confirmed. We look forward to seeing you!' : form.rsvp === 'maybe' ? 'Thanks for letting us know — please confirm when you can.' : 'Sorry you can’t make it. Thanks for letting us know.'}
                </p>
                {form.rsvp !== 'no' && form.pickupRequired && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700"><Icon name="truck" className="h-3.5 w-3.5" />Pick-up requested — we’ll share driver details</p>}
                <div className="mt-6"><Button variant="secondary" onClick={() => setDone(false)}>Change my response</Button></div>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5 p-6 sm:p-8">
                <div>
                  <p className="text-sm text-slate-600">Hi <b className="text-slate-900">{inv.guestName}</b>, will you attend?</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {CHOICES.map((c) => (
                      <button key={c.value} type="button" onClick={() => setForm((f) => ({ ...f, rsvp: c.value }))} aria-pressed={form.rsvp === c.value}
                        className={cx('flex items-center gap-2 rounded-2xl border px-3.5 py-3 text-left text-sm font-semibold transition sm:flex-col sm:items-center sm:text-center',
                          form.rsvp === c.value ? 'border-transparent bg-gradient-to-br text-white shadow-lg ' + c.tone : 'border-slate-900/10 bg-white/70 text-slate-700 hover:bg-white')}>
                        <Icon name={c.icon} className="h-5 w-5" />{c.label}
                      </button>
                    ))}
                  </div>
                </div>

                {form.rsvp && form.rsvp !== 'no' && (
                  <div className="animate-fade-in space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Additional guests with you"><Select value={String(form.plusOnes)} onChange={set('plusOnes')} options={Array.from({ length: 11 }, (_, i) => ({ value: String(i), label: i === 0 ? 'Just me' : `+${i}` }))} /></Field>
                      <Field label="Dietary requirements"><Input value={form.dietary} onChange={set('dietary')} maxLength={500} placeholder="Vegetarian, Jain, nut allergy…" /></Field>
                    </div>
                    <div className="rounded-2xl border border-slate-900/[0.07] bg-white/50 p-4">
                      <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Icon name="truck" className="h-4 w-4 text-indigo-600" />Travel & pick-up</p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Arriving by"><Select value={form.arrivalMode} onChange={set('arrivalMode')} options={ARRIVAL_MODES} placeholder="Select" /></Field>
                        <Field label="Flight / train no."><Input value={form.travelNumber} onChange={set('travelNumber')} maxLength={100} placeholder="AI 865" /></Field>
                        <Field label="Arrival date"><Input type="date" value={form.arrivalDate} onChange={set('arrivalDate')} /></Field>
                        <Field label="Arrival time"><Input type="time" value={form.arrivalTime} onChange={set('arrivalTime')} /></Field>
                      </div>
                      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                        <input type="checkbox" className="h-4 w-4 rounded" checked={form.pickupRequired} onChange={set('pickupRequired')} />
                        I need a pick-up on arrival
                      </label>
                    </div>
                  </div>
                )}

                <Field label="Message for the organiser (optional)"><Textarea rows={2} value={form.message} onChange={set('message')} maxLength={1000} /></Field>
                {error && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700">{error}</p>}
                <Button type="submit" size="lg" className="w-full" loading={busy}>Send my response</Button>
                <p className="text-center text-xs text-slate-400">Only the organiser can see your answers.</p>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
