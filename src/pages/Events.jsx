import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createRecord, isUpcoming, useCollection } from '../lib/db'
import { can, EVENT_STATUS } from '../lib/schema'
import { fmtDateTime, fmtMoney, downloadCSV } from '../lib/format'
import { Button, Card, EmptyState, OptionBadge, PageHeader, PageLoader, ProgressBar, SearchInput, Segmented, Select, useToast } from '../components/ui'
import DataTable from '../components/DataTable'
import { FormModal } from '../components/EntityForm'
import Icon from '../components/Icon'
import { DateTile } from './Dashboard'
import { eventFields, withClientName } from './eventFields'

export default function Events() {
  const { orgId, role, ctx, currency } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const events = useCollection(orgId, 'events', { order: 'startDate', dir: 'asc' })
  const contacts = useCollection(orgId, 'contacts', { order: 'name', dir: 'asc' })
  const guests = useCollection(orgId, 'guests')
  const expenses = useCollection(orgId, 'expenses')
  const [q, setQ] = useState('')
  const [when, setWhen] = useState('upcoming')
  const [status, setStatus] = useState('')
  const [view, setView] = useState(() => localStorage.getItem('events.view') || 'grid')
  const [creating, setCreating] = useState(false)

  useEffect(() => { if (params.get('new') && can(role, 'write')) { setCreating(true); setParams({}, { replace: true }) } }, [params, role, setParams])
  useEffect(() => { localStorage.setItem('events.view', view) }, [view])

  const stats = useMemo(() => {
    const g = {}; const x = {}
    guests.data.forEach((r) => { g[r.eventId] = (g[r.eventId] || 0) + 1 })
    expenses.data.forEach((r) => { x[r.eventId] = (x[r.eventId] || 0) + (Number(r.amount) || 0) })
    return { g, x }
  }, [guests.data, expenses.data])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    let l = events.data
    if (when === 'upcoming') l = l.filter((e) => isUpcoming(e.endDate || e.startDate))
    if (when === 'past') l = [...l.filter((e) => !isUpcoming(e.endDate || e.startDate))].reverse()
    if (status) l = l.filter((e) => (e.status || 'planning') === status)
    if (term) l = l.filter((e) => [e.name, e.venue, e.clientName, e.type, e.address].some((v) => v?.toLowerCase().includes(term)))
    return l
  }, [events.data, q, when, status])

  if (events.loading) return <PageLoader />

  const columns = [
    { key: 'name', label: 'Event', render: (e) => <div><p className="font-medium text-slate-900">{e.name}</p><p className="text-xs text-slate-500">{e.type || '—'}</p></div> },
    { key: 'startDate', label: 'Date', render: (e) => fmtDateTime(e.startDate) },
    { key: 'venue', label: 'Venue', hideOnMobile: true },
    { key: 'clientName', label: 'Client', hideOnMobile: true },
    { key: 'guests', label: 'Guests', sortable: false, render: (e) => `${stats.g[e.id] || 0}${e.capacity ? ` / ${e.capacity}` : ''}` },
    { key: 'budget', label: 'Budget', hideOnMobile: true, render: (e) => (e.budget ? fmtMoney(e.budget, currency) : '—') },
    { key: 'status', label: 'Status', render: (e) => <OptionBadge list={EVENT_STATUS} value={e.status} /> },
  ]

  return (
    <div>
      <PageHeader title="Events" subtitle={`${events.data.length} events in your workspace`}
        actions={(
          <>
            <Button variant="secondary" icon="download" onClick={() => downloadCSV('events.csv', list, [
              { label: 'Name', key: 'name' }, { label: 'Type', key: 'type' }, { label: 'Status', key: 'status' }, { label: 'Start', key: 'startDate' }, { label: 'End', key: 'endDate' },
              { label: 'Venue', key: 'venue' }, { label: 'Address', key: 'address' }, { label: 'Client', key: 'clientName' }, { label: 'Capacity', key: 'capacity' }, { label: 'Budget', key: 'budget' },
              { label: 'Guests', value: (e) => stats.g[e.id] || 0 }, { label: 'Spent', value: (e) => stats.x[e.id] || 0 },
            ])}>Export</Button>
            {can(role, 'write') && <Button icon="plus" onClick={() => setCreating(true)}>New event</Button>}
          </>
        )} />

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search events, venues, clients…" className="xl:w-80" />
        <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
          <Segmented value={when} onChange={setWhen} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }, { value: 'all', label: 'All' }]} />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} options={EVENT_STATUS} placeholder="All statuses" className="!w-auto min-w-36 flex-1 sm:flex-none" />
          <Segmented value={view} onChange={setView} options={[{ value: 'grid', icon: 'grid', title: 'Grid view' }, { value: 'list', icon: 'list', title: 'List view' }]} />
        </div>
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState icon="ticket" title={events.data.length ? 'No events match your filters' : 'No events yet'}
            description={events.data.length ? 'Try changing the filters above.' : 'Create your first event to start planning guests, tasks and budget.'}
            action={!events.data.length && can(role, 'write') && <Button icon="plus" onClick={() => setCreating(true)}>Create event</Button>} />
        </Card>
      ) : view === 'list' ? (
        <Card className="overflow-hidden"><DataTable columns={columns} rows={list} onRowClick={(e) => nav(`/events/${e.id}`)} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((e) => {
            const spent = stats.x[e.id] || 0
            const g = stats.g[e.id] || 0
            return (
              <Link key={e.id} to={`/events/${e.id}`} className="group">
                <Card hover className="flex h-full flex-col p-5">
                  <div className="flex items-start gap-3.5">
                    <DateTile date={e.startDate} />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1"><OptionBadge list={EVENT_STATUS} value={e.status} /></div>
                      <p className="line-clamp-2 font-bold leading-snug text-slate-900 transition group-hover:text-indigo-700">{e.name}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{e.type || 'Event'}{e.clientName ? ` · ${e.clientName}` : ''}</p>
                    </div>
                    <Icon name="arrowRight" className="mt-1 h-4 w-4 shrink-0 -translate-x-1 text-indigo-500 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                  </div>
                  <div className="mb-5 mt-4 space-y-1.5 text-sm text-slate-600">
                    <p className="flex items-center gap-2"><Icon name="clock" className="h-4 w-4 text-slate-400" />{fmtDateTime(e.startDate)}</p>
                    <p className="flex items-center gap-2 truncate"><Icon name="mapPin" className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{e.venue || 'Venue TBD'}</span></p>
                  </div>
                  <div className="mt-auto grid grid-cols-2 gap-4 border-t border-slate-900/[0.06] pt-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Guests</p>
                      <p className="text-sm font-semibold text-slate-800">{g}{e.capacity ? <span className="font-normal text-slate-400"> / {e.capacity}</span> : ''}</p>
                      {e.capacity > 0 && <div className="mt-1.5"><ProgressBar value={g} max={e.capacity} tone="emerald" /></div>}
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Budget</p>
                      <p className="truncate text-sm font-semibold text-slate-800">{fmtMoney(spent, currency)}{e.budget ? <span className="font-normal text-slate-400"> / {fmtMoney(e.budget, currency)}</span> : ''}</p>
                      {e.budget > 0 && <div className="mt-1.5"><ProgressBar value={spent} max={e.budget} /></div>}
                    </div>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}

      <FormModal open={creating} onClose={() => setCreating(false)} title="New event" size="lg"
        fields={eventFields(contacts.data)} submitLabel="Create event"
        onSubmit={async (v) => { const id = await createRecord(ctx, 'events', withClientName(v, contacts.data)); toast.success('Event created'); nav(`/events/${id}`) }} />
    </div>
  )
}
