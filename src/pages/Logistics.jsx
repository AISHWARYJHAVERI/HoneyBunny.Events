import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { updateRecord, useCollection } from '../lib/db'
import { can, TRIP_STATUS, TRIP_TYPES } from '../lib/schema'
import { downloadCSV, fmtDate, localDateStr } from '../lib/format'
import { Button, Card, EmptyState, PageHeader, PageLoader, SearchInput, Segmented, Select, StatCard, useToast } from '../components/ui'
import Icon from '../components/Icon'
import { StatusCell } from '../components/EventSection'
import { WhatsAppButton, WhatsAppModal } from '../components/WhatsApp'
import { TEMPLATES } from '../lib/whatsapp'
import { tripVars } from './event/modules'

/** Dispatch board: every pick-up, drop, transfer and tour across all events. */
export default function Logistics() {
  const { orgId, role, ctx, org } = useAuth()
  const toast = useToast()
  const w = can(role, 'write')
  const trips = useCollection(orgId, 'transport', { order: 'dateTime', dir: 'asc' })
  const events = useCollection(orgId, 'events')
  const guests = useCollection(orgId, 'guests')
  const [range, setRange] = useState('upcoming')
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [wa, setWa] = useState(null)
  const today = localDateStr()
  const tomorrow = localDateStr(new Date(Date.now() + 86400000))

  const evById = useMemo(() => Object.fromEntries(events.data.map((e) => [e.id, e])), [events.data])
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return trips.data.filter((r) => {
      const day = (r.dateTime || '').slice(0, 10)
      if (range === 'today' && day !== today) return false
      if (range === 'tomorrow' && day !== tomorrow) return false
      if (range === 'upcoming' && (!day || day < today || ['completed', 'cancelled'].includes(r.status))) return false
      if (type && r.type !== type) return false
      if (t && ![r.from, r.to, r.driverName, r.vehicle, r.vehicleNumber, r.guestNames, evById[r.eventId]?.name].some((v) => v?.toLowerCase().includes(t))) return false
      return true
    })
  }, [trips.data, range, type, q, today, tomorrow, evById])

  if (trips.loading) return <PageLoader />

  const byDay = {}
  list.forEach((r) => { (byDay[(r.dateTime || '').slice(0, 10) || 'none'] ||= []).push(r) })
  const days = Object.keys(byDay).sort((a, b) => (a === 'none' ? 1 : b === 'none' ? -1 : a.localeCompare(b)))
  const todays = trips.data.filter((r) => (r.dateTime || '').startsWith(today) && r.status !== 'cancelled')
  const unassigned = trips.data.filter((r) => !r.driverName && !['completed', 'cancelled'].includes(r.status) && (r.dateTime || '') >= today)

  const setStatus = async (r, status) => {
    try { await updateRecord(ctx, 'transport', r.id, { status }, { label: `${r.from} → ${r.to}: ${TRIP_STATUS.find((s) => s.value === status)?.label}` }) } catch (e) { toast.error(e) }
  }
  const env = (r) => ({ event: evById[r.eventId] || {}, org, guests: guests.data })

  return (
    <div>
      <PageHeader title="Logistics" subtitle="Pick-ups, drops, transfers and tours across all events"
        actions={<Button variant="secondary" icon="download" disabled={!list.length} onClick={() => downloadCSV('logistics.csv', list, [
          { label: 'Event', value: (r) => evById[r.eventId]?.name || '' }, { label: 'Type', key: 'type' }, { label: 'Date & time', key: 'dateTime' },
          { label: 'From', key: 'from' }, { label: 'To', key: 'to' }, { label: 'Vehicle', key: 'vehicle' }, { label: 'Vehicle no.', key: 'vehicleNumber' },
          { label: 'Driver', key: 'driverName' }, { label: 'Driver phone', key: 'driverPhone' }, { label: 'Guests', key: 'guestNames' }, { label: 'Status', key: 'status' },
        ])}>Export</Button>} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Today’s trips" value={todays.length} icon="truck" tone="sky" hint={`${todays.filter((r) => r.status === 'completed').length} completed`} />
        <StatCard label="On the way" value={trips.data.filter((r) => r.status === 'en_route').length} icon="arrowRight" tone="amber" />
        <StatCard label="Need a driver" value={unassigned.length} icon="user" tone={unassigned.length ? 'rose' : 'emerald'} hint="Upcoming trips without driver" />
        <StatCard label="Guests moving today" value={new Set(todays.flatMap((r) => r.guestIds || [])).size} icon="users" tone="violet" />
      </div>

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search route, driver, guest, event…" className="xl:w-80" />
        <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
          <Segmented value={range} onChange={setRange} options={[{ value: 'today', label: 'Today' }, { value: 'tomorrow', label: 'Tomorrow' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'all', label: 'All' }]} />
          <Select value={type} onChange={(e) => setType(e.target.value)} options={TRIP_TYPES} placeholder="All trip types" className="!w-auto min-w-40" />
        </div>
      </div>

      {list.length === 0 ? (
        <Card><EmptyState icon="truck" title="No trips here" description="Add pick-ups and drops from an event’s “Pick-up & Drop” tab — they all show up on this board." /></Card>
      ) : (
        <div className="space-y-6">
          {days.map((day) => (
            <section key={day}>
              <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-700">
                <Icon name="calendar" className="h-4 w-4 text-indigo-500" />
                {day === 'none' ? 'No date' : day === today ? 'Today' : day === tomorrow ? 'Tomorrow' : fmtDate(day, { weekday: 'long', month: 'long', day: 'numeric' })}
                <span className="font-medium text-slate-400">· {byDay[day].length}</span>
              </h2>
              <div className="grid gap-3 lg:grid-cols-2">
                {byDay[day].map((r) => {
                  const ev = evById[r.eventId]
                  return (
                    <Card key={r.id} className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-14 shrink-0 rounded-xl border border-white bg-white/80 py-1.5 text-center shadow-sm">
                          <p className="text-sm font-extrabold text-slate-900">{r.dateTime ? r.dateTime.slice(11, 16) : '--:--'}</p>
                          <p className="text-[10px] font-bold uppercase text-slate-400">{TRIP_TYPES.find((t) => t.value === r.type)?.label}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900"><span className="truncate">{r.from || '—'}</span><Icon name="arrowRight" className="h-3.5 w-3.5 shrink-0 text-slate-400" /><span className="truncate">{r.to || '—'}</span></p>
                          {ev ? <Link to={`/events/${ev.id}`} className="block truncate text-xs font-medium text-indigo-600 hover:underline">{ev.name}</Link> : <p className="text-xs text-slate-400">Event removed</p>}
                          <p className="mt-1.5 truncate text-xs text-slate-600">
                            {r.driverName ? <><b className="font-semibold">{r.driverName}</b>{r.driverPhone ? ` · ${r.driverPhone}` : ''}</> : <span className="font-semibold text-rose-600">No driver yet</span>}
                            {[r.vehicle, r.vehicleNumber].filter(Boolean).length ? ` · ${[r.vehicle, r.vehicleNumber].filter(Boolean).join(' ')}` : ''}
                          </p>
                          <p className="truncate text-xs text-slate-500" title={r.guestNames}>{r.guestIds?.length || 0} guest{(r.guestIds?.length || 0) === 1 ? '' : 's'}{r.guestNames ? `: ${r.guestNames}` : ''}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-900/[0.06] pt-3">
                        <StatusCell row={r} field="status" options={TRIP_STATUS} editable={w} onChange={(v) => setStatus(r, v)} />
                        <span className="ml-auto flex gap-1.5">
                          {r.driverPhone && <WhatsAppButton label="Driver" className="!h-8 !rounded-lg !px-2.5 !text-xs" onClick={() => setWa({ title: `Trip sheet → ${r.driverName || 'driver'}`, templates: TEMPLATES.driver, vars: tripVars(r, env(r)), recipients: [{ id: `${r.id}-driver`, name: r.driverName || 'Driver', phone: r.driverPhone }] })} />}
                          {(r.guestIds?.length || 0) > 0 && <WhatsAppButton label="Guests" className="!h-8 !rounded-lg !px-2.5 !text-xs" onClick={() => { const ids = new Set(r.guestIds); setWa({ title: `Notify ${ids.size} passengers`, templates: TEMPLATES.tripGuest, vars: tripVars(r, env(r)), recipients: guests.data.filter((g) => ids.has(g.id)).map((g) => ({ id: g.id, name: g.name, phone: g.phone })) }) }} />}
                        </span>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}
      <WhatsAppModal open={!!wa} onClose={() => setWa(null)} recipients={wa?.recipients || []} templates={wa?.templates} vars={wa?.vars} title={wa?.title} entity="transport" />
      {range !== 'all' && trips.data.length > list.length && <p className="mt-4 text-center text-xs text-slate-400">Showing {list.length} of {trips.data.length} trips · <button type="button" className="font-semibold text-indigo-600 hover:underline" onClick={() => setRange('all')}>show all</button></p>}
    </div>
  )
}
