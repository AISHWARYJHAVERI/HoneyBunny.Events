import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createMany, createRecord, deleteEventCascade, deleteRecord, updateRecord, useCollection, useDocument } from '../lib/db'
import { can, EVENT_STATUS, EXPENSE_CATEGORIES, PRIORITIES, RSVP, TICKET_TYPES } from '../lib/schema'
import { downloadCSV, fmtDate, fmtDateTime, fmtMoney, isEmail, localDateStr } from '../lib/format'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, Modal, OptionBadge, PageLoader, ProgressBar, SearchInput, Select, StatCard, Tabs, Textarea, cx, useToast,
} from '../components/ui'
import DataTable from '../components/DataTable'
import { FormModal } from '../components/EntityForm'
import Icon from '../components/Icon'
import { eventFields, withClientName } from './eventFields'
import { taskFields, withTaskNames } from './Tasks'
import { WhatsAppButton, WhatsAppModal } from '../components/WhatsApp'
import { TEMPLATES, eventVars } from '../lib/whatsapp'

const guestFields = [
  { name: 'name', label: 'Full name', required: true },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'ticketType', label: 'Ticket type', type: 'select', options: TICKET_TYPES, default: 'General' },
  { name: 'rsvp', label: 'RSVP', type: 'select', options: RSVP, default: 'pending', required: true },
  { name: 'checkedIn', label: 'Checked in', type: 'checkbox', checkLabel: 'Guest has arrived' },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2, placeholder: 'Dietary needs, accessibility, seating…' },
]

function expenseFields(vendors) {
  return [
    { name: 'item', label: 'Item', required: true, span: 2, placeholder: 'Venue rental' },
    { name: 'category', label: 'Category', type: 'select', options: EXPENSE_CATEGORIES },
    { name: 'vendorId', label: 'Vendor', type: 'select', options: vendors.map((v) => ({ value: v.id, label: v.name })) },
    { name: 'amount', label: 'Amount', type: 'number', min: 0, step: 'any', required: true },
    { name: 'dueDate', label: 'Payment due', type: 'date' },
    { name: 'paid', label: 'Paid', type: 'checkbox', checkLabel: 'Payment completed' },
    { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
  ]
}

export default function EventDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { orgId, role, ctx, currency, org } = useAuth()
  const ev = useDocument(orgId, 'events', id)
  const guests = useCollection(orgId, 'guests', { filter: ['eventId', '==', id], order: 'name', dir: 'asc' })
  const tasks = useCollection(orgId, 'tasks', { filter: ['eventId', '==', id], order: 'dueDate', dir: 'asc' })
  const expenses = useCollection(orgId, 'expenses', { filter: ['eventId', '==', id], order: 'createdAt', dir: 'desc' })
  const contacts = useCollection(orgId, 'contacts', { order: 'name', dir: 'asc' })
  const vendors = useCollection(orgId, 'vendors', { order: 'name', dir: 'asc' })
  const members = useCollection(orgId, 'members', { queryOrder: 'joinedAt', order: 'displayName', dir: 'asc' })
  const [tab, setTab] = useState('overview')
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [modal, setModal] = useState(null) // { kind: 'guest'|'task'|'expense', item }
  const [confirm, setConfirm] = useState(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [wa, setWa] = useState(null) // { recipients, templates, title, entity }
  const [gq, setGq] = useState('')
  const [rsvpFilter, setRsvpFilter] = useState('')
  const w = can(role, 'write')
  const d = can(role, 'delete')

  const s = useMemo(() => {
    const g = guests.data
    const spent = expenses.data.reduce((a, x) => a + (Number(x.amount) || 0), 0)
    const paid = expenses.data.filter((x) => x.paid).reduce((a, x) => a + (Number(x.amount) || 0), 0)
    return {
      total: g.length, yes: g.filter((x) => x.rsvp === 'yes').length, no: g.filter((x) => x.rsvp === 'no').length,
      maybe: g.filter((x) => x.rsvp === 'maybe').length, pending: g.filter((x) => !x.rsvp || x.rsvp === 'pending').length,
      checkedIn: g.filter((x) => x.checkedIn).length, spent, paid,
      tasksDone: tasks.data.filter((t) => t.status === 'done').length,
    }
  }, [guests.data, expenses.data, tasks.data])

  const filteredGuests = useMemo(() => {
    const t = gq.trim().toLowerCase()
    return guests.data.filter((g) => (!rsvpFilter || (g.rsvp || 'pending') === rsvpFilter) && (!t || [g.name, g.email, g.phone, g.ticketType].some((v) => v?.toLowerCase().includes(t))))
  }, [guests.data, gq, rsvpFilter])

  if (ev.loading) return <PageLoader />
  if (!ev.data) {
    return (
      <Card><EmptyState icon="ticket" title="Event not found" description="It may have been deleted, or you may not have access." action={<Link to="/events"><Button variant="secondary">Back to events</Button></Link>} /></Card>
    )
  }
  const e = ev.data
  const remaining = (Number(e.budget) || 0) - s.spent
  const waVars = { ...eventVars(e, org), status: EVENT_STATUS.find((x) => x.value === e.status)?.label || 'Planning', confirmed: s.yes, invited: s.total }
  const client = contacts.data.find((c) => c.id === e.clientId)
  const guestRecipient = (g) => ({ id: g.id, name: g.name, phone: g.phone })
  const openGuestWa = (list, title) => setWa({ recipients: list.map(guestRecipient), templates: TEMPLATES.guest, title, entity: 'guests' })

  const quick = async (name, item, patch) => {
    try { await updateRecord(ctx, name, item.id, patch, { log: false }) } catch (err) { toast.error(err) }
  }

  const saveModal = async (values) => {
    const { kind, item } = modal
    if (kind === 'guest') {
      const data = { ...values, eventId: id }
      if (item) await updateRecord(ctx, 'guests', item.id, data)
      else await createRecord(ctx, 'guests', data)
    } else if (kind === 'task') {
      const data = withTaskNames({ ...values, eventId: id }, [e], members.data)
      if (item) await updateRecord(ctx, 'tasks', item.id, data)
      else await createRecord(ctx, 'tasks', data)
    } else {
      const v = vendors.data.find((x) => x.id === values.vendorId)
      const data = { ...values, eventId: id, vendorName: v ? v.name : '' }
      if (item) await updateRecord(ctx, 'expenses', item.id, data)
      else await createRecord(ctx, 'expenses', data)
    }
    toast.success(item ? 'Saved' : 'Added')
  }

  const askDelete = (name, item, label) => setConfirm({
    title: `Delete ${label}?`, message: `“${item.name || item.title || item.item}” will be permanently removed.`,
    run: async () => { await deleteRecord(ctx, name, item.id, item.name || item.title || item.item); setModal(null); toast.success('Deleted') },
  })

  const guestCols = [
    { key: 'name', label: 'Guest', render: (g) => <div><p className="font-medium text-slate-900">{g.name}</p><p className="text-xs text-slate-500">{g.email || g.phone || '—'}</p></div> },
    { key: 'ticketType', label: 'Ticket', hideOnMobile: true, render: (g) => (g.ticketType ? <Badge>{g.ticketType}</Badge> : '—') },
    {
      key: 'rsvp', label: 'RSVP', render: (g) => (w ? (
        <select value={g.rsvp || 'pending'} onClick={(ev2) => ev2.stopPropagation()} onChange={(ev2) => quick('guests', g, { rsvp: ev2.target.value })}
          className="select-chevron h-8 rounded-lg border border-white/80 bg-white/70 pl-2.5 pr-8 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none focus:ring-4 focus:ring-indigo-500/15">
          {RSVP.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      ) : <OptionBadge list={RSVP} value={g.rsvp || 'pending'} />),
    },
    {
      key: 'checkedIn', label: 'Check-in', render: (g) => (
        <button type="button" disabled={!w} onClick={(ev2) => { ev2.stopPropagation(); quick('guests', g, { checkedIn: !g.checkedIn }) }}
          className={cx('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 transition disabled:cursor-default',
            g.checkedIn ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-white ring-emerald-400/40 shadow-md shadow-emerald-500/25' : 'bg-white/70 text-slate-500 ring-white hover:bg-white hover:text-slate-700')}>
          <Icon name={g.checkedIn ? 'checkCircle' : 'clock'} className="h-3.5 w-3.5" />{g.checkedIn ? 'Checked in' : 'Not arrived'}
        </button>
      ),
    },
    { key: '_wa', label: 'WhatsApp', sortable: false, render: (g) => <WhatsAppButton compact disabled={!g.phone} onClick={() => openGuestWa([g], `WhatsApp ${g.name}`)} /> },
  ]

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'guests', label: 'Guests', count: s.total },
    { value: 'tasks', label: 'Tasks', count: tasks.data.length },
    { value: 'budget', label: 'Budget', count: expenses.data.length },
  ]

  return (
    <div>
      <Link to="/events" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800"><Icon name="arrowLeft" className="h-4 w-4" /> Events</Link>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{e.name}</h1>
            <OptionBadge list={EVENT_STATUS} value={e.status} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
            <span className="flex items-center gap-1.5"><Icon name="clock" className="h-4 w-4" />{fmtDateTime(e.startDate)}{e.endDate ? ` → ${fmtDateTime(e.endDate)}` : ''}</span>
            {e.venue && <span className="flex items-center gap-1.5"><Icon name="mapPin" className="h-4 w-4" />{e.venue}</span>}
            {e.type && <span className="flex items-center gap-1.5"><Icon name="ticket" className="h-4 w-4" />{e.type}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {w && (
            <Select value={e.status || 'planning'} onChange={(ev2) => updateRecord(ctx, 'events', id, { status: ev2.target.value }, { label: e.name }).then(() => toast.success('Status updated')).catch(toast.error)}
              options={EVENT_STATUS} className="md:!w-40" aria-label="Change status" />
          )}
          {client?.phone && <WhatsAppButton label="Message client" onClick={() => setWa({ recipients: [{ id: client.id, name: client.name, phone: client.phone }], templates: TEMPLATES.client, title: `WhatsApp ${client.name}`, entity: 'contacts' })} />}
          {w && <Button variant="secondary" icon="pencil" onClick={() => setEditing(true)}>Edit</Button>}
          {d && <Button variant="secondary" icon="trash" className="!text-rose-600" onClick={() => setConfirmDelete(true)}>Delete</Button>}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Guests" value={`${s.total}${e.capacity ? ` / ${e.capacity}` : ''}`} icon="users" hint={`${s.yes} attending · ${s.pending} pending`} />
        <StatCard label="Checked in" value={s.checkedIn} icon="checkCircle" tone="emerald" hint={s.yes ? `${Math.round((s.checkedIn / s.yes) * 100)}% of attending` : 'No confirmed guests'} />
        <StatCard label="Spent" value={fmtMoney(s.spent, currency)} icon="money" tone={remaining < 0 ? 'rose' : 'amber'} hint={e.budget ? `${fmtMoney(Math.abs(remaining), currency)} ${remaining < 0 ? 'over budget' : 'remaining'}` : 'No budget set'} />
        <StatCard label="Tasks" value={`${s.tasksDone} / ${tasks.data.length}`} icon="list" tone="violet" hint={tasks.data.length ? `${Math.round((s.tasksDone / tasks.data.length) * 100)}% complete` : 'No tasks yet'} />
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'overview' && (
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="p-5 xl:col-span-2">
            <h2 className="font-semibold text-slate-900">Details</h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              {[
                ['Starts', fmtDateTime(e.startDate)], ['Ends', e.endDate ? fmtDateTime(e.endDate) : '—'],
                ['Venue', e.venue || '—'], ['Address', e.address || '—'],
                ['Capacity', e.capacity ? e.capacity : '—'], ['Budget', e.budget ? fmtMoney(e.budget, currency) : '—'],
                ['Client', e.clientName || '—'], ['Type', e.type || '—'],
              ].map(([k, v]) => (
                <div key={k}><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{k}</dt><dd className="mt-1 text-sm text-slate-800">{v}</dd></div>
              ))}
            </dl>
            {e.description && (
              <div className="mt-6 border-t border-slate-900/[0.06] pt-5">
                <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400">Description</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{e.description}</p>
              </div>
            )}
          </Card>
          <div className="space-y-6">
            <Card className="p-5">
              <h2 className="font-semibold text-slate-900">RSVP breakdown</h2>
              <div className="mt-4 space-y-3">
                {[['Attending', s.yes, 'bg-emerald-500'], ['Maybe', s.maybe, 'bg-amber-500'], ['Pending', s.pending, 'bg-slate-400'], ['Declined', s.no, 'bg-rose-500']].map(([k, v, c]) => (
                  <div key={k}>
                    <div className="mb-1 flex justify-between text-xs"><span className="text-slate-600">{k}</span><span className="font-semibold text-slate-800">{v}</span></div>
                    <div className="h-2 rounded-full bg-slate-900/[0.07]"><div className={cx('h-2 rounded-full transition-all duration-500', c)} style={{ width: `${s.total ? (v / s.total) * 100 : 0}%` }} /></div>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <h2 className="font-semibold text-slate-900">Budget</h2>
              <p className="mt-1 text-sm text-slate-500">{fmtMoney(s.spent, currency)} committed of {e.budget ? fmtMoney(e.budget, currency) : 'no budget'}</p>
              <div className="mt-3"><ProgressBar value={s.spent} max={e.budget || 0} /></div>
              <div className="mt-3 flex justify-between text-xs text-slate-500"><span>Paid {fmtMoney(s.paid, currency)}</span><span>Unpaid {fmtMoney(s.spent - s.paid, currency)}</span></div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'guests' && (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-900/[0.06] p-4 xl:flex-row xl:items-center">
            <SearchInput value={gq} onChange={setGq} placeholder="Search guests…" className="xl:w-72" />
            <Select value={rsvpFilter} onChange={(ev2) => setRsvpFilter(ev2.target.value)} options={RSVP} placeholder="All RSVPs" className="md:!w-40" />
            <div className="flex flex-wrap gap-2 xl:ml-auto">
              <Button variant="secondary" size="sm" icon="download" onClick={() => downloadCSV(`${e.name}-guests.csv`, filteredGuests, [
                { label: 'Name', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Ticket', key: 'ticketType' },
                { label: 'RSVP', key: 'rsvp' }, { label: 'Checked in', value: (g) => (g.checkedIn ? 'Yes' : 'No') }, { label: 'Notes', key: 'notes' },
              ])}>Export</Button>
              <WhatsAppButton label="WhatsApp guests" className="!h-8 !rounded-lg !px-3 !text-xs" disabled={!filteredGuests.some((g) => g.phone)}
                onClick={() => openGuestWa(filteredGuests.filter((g) => g.phone), `WhatsApp ${filteredGuests.filter((g) => g.phone).length} guests`)} />
              {w && <Button variant="secondary" size="sm" icon="upload" onClick={() => setBulkOpen(true)}>Bulk add</Button>}
              {w && <Button size="sm" icon="plus" onClick={() => setModal({ kind: 'guest' })}>Add guest</Button>}
            </div>
          </div>
          <DataTable columns={guestCols} rows={filteredGuests} onRowClick={(g) => setModal({ kind: 'guest', item: g })}
            empty={<EmptyState icon="users" title={guests.data.length ? 'No guests match' : 'No guests yet'} description={guests.data.length ? '' : 'Add guests one by one or paste a list with Bulk add.'} />} />
        </Card>
      )}

      {tab === 'tasks' && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-900/[0.06] p-4">
            <h2 className="font-semibold text-slate-900">Event tasks</h2>
            {w && <Button size="sm" icon="plus" onClick={() => setModal({ kind: 'task' })}>Add task</Button>}
          </div>
          {tasks.data.length === 0 ? <EmptyState icon="checkCircle" title="No tasks yet" description="Break the event down into actionable to-dos and assign owners." /> : (
            <ul className="divide-y divide-slate-900/[0.06]">
              {tasks.data.map((t) => {
                const late = t.status !== 'done' && t.dueDate && t.dueDate < localDateStr()
                return (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/55">
                    <button type="button" disabled={!w} onClick={() => quick('tasks', t, { status: t.status === 'done' ? 'todo' : 'done' })} aria-label="Toggle done"
                      className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-1 transition', t.status === 'done' ? 'bg-emerald-500 text-white ring-emerald-500' : 'ring-slate-300 hover:ring-indigo-500')}>
                      {t.status === 'done' && <Icon name="check" className="h-3 w-3" strokeWidth={3} />}
                    </button>
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setModal({ kind: 'task', item: t })}>
                      <p className={cx('truncate text-sm font-medium', t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>{t.title}</p>
                      <p className="truncate text-xs text-slate-500">{t.assigneeName || 'Unassigned'}{t.dueDate ? ` · due ${fmtDate(t.dueDate)}` : ''}</p>
                    </button>
                    {late && <Badge color="rose">Overdue</Badge>}
                    <OptionBadge list={PRIORITIES} value={t.priority} />
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      )}

      {tab === 'budget' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            {[['Budget', e.budget || 0, 'text-slate-900'], ['Committed', s.spent, 'text-slate-900'], ['Paid', s.paid, 'text-emerald-600'], [remaining < 0 ? 'Over budget' : 'Remaining', Math.abs(remaining), remaining < 0 ? 'text-rose-600' : 'text-indigo-600']].map(([k, v, c]) => (
              <Card key={k} className="p-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{k}</p><p className={cx('mt-1 text-xl font-bold', c)}>{fmtMoney(v, currency)}</p></Card>
            ))}
          </div>
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-900/[0.06] p-4">
              <h2 className="font-semibold text-slate-900">Expenses</h2>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" icon="download" onClick={() => downloadCSV(`${e.name}-expenses.csv`, expenses.data, [
                  { label: 'Item', key: 'item' }, { label: 'Category', key: 'category' }, { label: 'Vendor', key: 'vendorName' }, { label: 'Amount', key: 'amount' },
                  { label: 'Paid', value: (x) => (x.paid ? 'Yes' : 'No') }, { label: 'Due', key: 'dueDate' }, { label: 'Notes', key: 'notes' },
                ])}>Export</Button>
                {w && <Button size="sm" icon="plus" onClick={() => setModal({ kind: 'expense' })}>Add expense</Button>}
              </div>
            </div>
            <DataTable rows={expenses.data} onRowClick={(x) => setModal({ kind: 'expense', item: x })}
              empty={<EmptyState icon="money" title="No expenses yet" description="Track vendor quotes, deposits and payments against your budget." />}
              columns={[
                { key: 'item', label: 'Item', render: (x) => <div><p className="font-medium text-slate-900">{x.item}</p><p className="text-xs text-slate-500">{x.category || '—'}</p></div> },
                { key: 'vendorName', label: 'Vendor', hideOnMobile: true },
                { key: 'dueDate', label: 'Due', hideOnMobile: true, render: (x) => (x.dueDate ? fmtDate(x.dueDate) : '—') },
                { key: 'amount', label: 'Amount', render: (x) => <span className="font-semibold text-slate-900">{fmtMoney(x.amount, currency)}</span> },
                {
                  key: 'paid', label: 'Status', render: (x) => (
                    <button type="button" disabled={!w} onClick={(ev2) => { ev2.stopPropagation(); quick('expenses', x, { paid: !x.paid }) }} className="disabled:cursor-default">
                      <Badge color={x.paid ? 'emerald' : 'amber'} dot>{x.paid ? 'Paid' : 'Unpaid'}</Badge>
                    </button>
                  ),
                },
              ]} />
          </Card>
        </div>
      )}

      <FormModal open={editing} onClose={() => setEditing(false)} title="Edit event" size="lg" fields={eventFields(contacts.data)} initial={e}
        onSubmit={async (v) => { await updateRecord(ctx, 'events', id, withClientName(v, contacts.data)); toast.success('Event updated') }} />

      <FormModal open={!!modal} onClose={() => setModal(null)} readOnly={!w}
        title={modal ? `${modal.item ? (w ? 'Edit' : 'View') : 'Add'} ${modal.kind}` : ''}
        fields={modal?.kind === 'guest' ? guestFields : modal?.kind === 'task' ? taskFields([e], members.data).filter((f) => f.name !== 'eventId') : expenseFields(vendors.data)}
        initial={modal?.item || (modal?.kind === 'task' ? { eventId: id } : undefined)}
        onSubmit={saveModal}
        extra={modal?.kind === 'guest' && modal.item?.phone ? <WhatsAppButton onClick={() => openGuestWa([modal.item], `WhatsApp ${modal.item.name}`)} /> : null}
        onDelete={modal?.item && d ? () => askDelete(modal.kind === 'guest' ? 'guests' : modal.kind === 'task' ? 'tasks' : 'expenses', modal.item, modal.kind) : undefined} />

      <WhatsAppModal open={!!wa} onClose={() => setWa(null)} recipients={wa?.recipients || []} templates={wa?.templates} vars={waVars} title={wa?.title} entity={wa?.entity} />
      <BulkGuests open={bulkOpen} onClose={() => setBulkOpen(false)} onImport={async (rows) => { await createMany(ctx, 'guests', rows.map((r) => ({ ...r, eventId: id }))); toast.success(`${rows.length} guests added`) }} />

      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title={confirm?.title} message={confirm?.message} onConfirm={async () => { await confirm.run() }} />
      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this event?"
        message={`“${e.name}” and all of its ${s.total} guests, ${tasks.data.length} tasks and ${expenses.data.length} expenses will be permanently deleted. This cannot be undone.`}
        onConfirm={async () => { await deleteEventCascade(ctx, id, e.name); toast.success('Event deleted'); nav('/events') }} />
    </div>
  )
}

function BulkGuests({ open, onClose, onImport }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const [name = '', email = '', phone = ''] = l.split(/[,;\t]/).map((x) => x.trim())
    return { name, email: isEmail(email) ? email : '', phone, rsvp: 'pending', ticketType: 'General', checkedIn: false }
  }).filter((r) => r.name)
  return (
    <Modal open={open} onClose={onClose} title="Bulk add guests" description="One guest per line: Name, Email, Phone (email and phone optional)."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!rows.length || rows.length > 2000}
        onClick={async () => { setBusy(true); try { await onImport(rows); setText(''); onClose() } catch (e) { toast.error(e) } finally { setBusy(false) } }}>Add {rows.length || ''} guests</Button></>}>
      <Textarea rows={10} value={text} onChange={(ev) => setText(ev.target.value)} placeholder={'Jane Cooper, jane@example.com, +1 555 0100\nWade Warren, wade@example.com'} className="font-mono text-xs" />
      <p className="mt-2 text-xs text-slate-500">{rows.length} valid row{rows.length === 1 ? '' : 's'} detected{rows.length > 2000 ? ' — maximum is 2000 per import' : ''}. Tip: paste directly from a spreadsheet.</p>
    </Modal>
  )
}

