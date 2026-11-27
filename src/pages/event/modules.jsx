import { Badge, OptionBadge, cx, DOT } from '../../components/ui'
import Icon from '../../components/Icon'
import {
  CREW_STATUS, DEPARTMENTS, MARKETING_CHANNELS, MARKETING_STATUS, PRODUCTION_CATEGORIES, PRODUCTION_STATUS,
  SCHEDULE_TYPES, TRIP_STATUS, TRIP_TYPES,
} from '../../lib/schema'
import { fmtDate, fmtDateTime, fmtMoney, fmtNumber, safeUrl } from '../../lib/format'
import { TEMPLATES, eventVars } from '../../lib/whatsapp'

const label = (list, v) => list.find((x) => x.value === v)?.label || ''
const sum = (rows, k) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0)
const two = (a, b) => <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{a}</p>{b && <p className="truncate text-xs text-slate-500">{b}</p>}</div>

/* ---------------- Transport (pick-up / drop / transfers / tours) ---------------- */
const guestOptions = (guests) => guests.map((g) => ({
  value: g.id, label: g.name,
  hint: [g.arrivalDate && fmtDate(g.arrivalDate, { month: 'short', day: 'numeric' }), g.arrivalTime, g.travelNumber, g.pickupRequired && 'needs pick-up'].filter(Boolean).join(' · ') || g.phone || '',
}))

export function tripVars(t, env) {
  const ids = new Set(t.guestIds || [])
  const people = env.guests.filter((g) => ids.has(g.id))
  return {
    ...eventVars(env.event, env.org),
    tripType: label(TRIP_TYPES, t.type) || 'Trip', when: t.dateTime ? fmtDateTime(t.dateTime) : 'time to be confirmed',
    from: t.from || '—', to: t.to || '—', vehicle: [t.vehicle, t.vehicleNumber].filter(Boolean).join(' · ') || '—',
    driver: t.driverName || 'to be assigned', driverPhone: t.driverPhone ? `(${t.driverPhone})` : '',
    count: people.length, guestList: people.map((g) => `• ${g.name}${g.phone ? ` (${g.phone})` : ''}${g.travelNumber ? ` — ${g.travelNumber}` : ''}`).join('\n') || '—',
  }
}

export const transportModule = {
  name: 'transport', title: 'Trips', singular: 'Trip', icon: 'truck',
  help: (env) => (
    <>
      <p><b>How to add a pick-up or drop:</b> press <b>Add trip</b> → choose the type → fill <b>Date &amp; time</b>, <b>From</b> and <b>To</b> (these 3 are required) → add vehicle and driver if known → tick the guests travelling → <b>Save</b>.</p>
      {env.guests.length === 0
        ? <p className="mt-1 font-semibold text-amber-700">This event has no guests yet, so there is nobody to pick as a passenger. Add guests in the “Guests &amp; RSVP” tab first (you can still save a trip without passengers).</p>
        : <p className="mt-1 text-slate-500">Tip: in the Hospitality tab, tick guests who need a ride and press “Create pick-up” — the trip is filled in for you.</p>}
    </>
  ),
  empty: 'Plan airport pick-ups, hotel drops, venue transfers and tours. Assign a vehicle, driver and guests to each trip.',
  searchKeys: ['from', 'to', 'vehicle', 'vehicleNumber', 'driverName', 'guestNames', 'notes'],
  sort: { key: 'dateTime', dir: 'asc' },
  statusField: 'status', statusOptions: TRIP_STATUS,
  groupField: 'type', groupOptions: TRIP_TYPES, showEmptyGroups: true,
  defaults: () => ({ type: 'pickup', status: 'scheduled' }),
  fields: (env) => [
    { name: 'type', label: 'Trip type', type: 'select', options: TRIP_TYPES, required: true },
    { name: 'dateTime', label: 'Date & time', type: 'datetime-local', required: true },
    { name: 'from', label: 'From', placeholder: 'Airport T2 / Hotel lobby', required: true },
    { name: 'to', label: 'To', placeholder: 'Hotel / Venue', required: true },
    { name: '_s1', type: 'section', label: 'Vehicle & driver' },
    { name: 'vehicle', label: 'Vehicle', placeholder: 'Innova / Sedan / 20-seat coach' },
    { name: 'vehicleNumber', label: 'Vehicle number', placeholder: 'MH 01 AB 1234' },
    { name: 'driverName', label: 'Driver name' },
    { name: 'driverPhone', label: 'Driver phone', type: 'tel', placeholder: '+91 98765 43210' },
    { name: 'capacity', label: 'Seats', type: 'number', min: 0 },
    { name: 'cost', label: 'Cost', type: 'number', min: 0, step: 'any' },
    { name: '_s2', type: 'section', label: 'Passengers' },
    env.guests.length
      ? { name: 'guestIds', label: (v) => `Guests on this trip${v.capacity ? ` (max ${v.capacity})` : ''}`, type: 'multiselect', span: 2, options: guestOptions(env.guests) }
      : { name: '_noGuests', type: 'section', label: 'No guests on this event yet — add them in “Guests & RSVP”, then edit this trip to assign passengers' },
    { name: 'notes', label: 'Notes', type: 'textarea', span: 2, placeholder: 'Meeting point, placard name, luggage…' },
  ],
  prepare: (v, env) => {
    const ids = new Set(v.guestIds || [])
    return { ...v, guestNames: env.guests.filter((g) => ids.has(g.id)).map((g) => g.name).join(', ').slice(0, 5000) }
  },
  columns: () => [
    { key: 'dateTime', wrap: true, label: 'When', render: (t) => two(t.dateTime ? fmtDateTime(t.dateTime) : 'Time TBD', <OptionBadge list={TRIP_TYPES} value={t.type} />) },
    { key: 'from', wrap: true, label: 'Route', render: (t) => <span className="text-sm"><span>{t.from || '—'}</span> <Icon name="arrowRight" className="inline h-3.5 w-3.5 text-slate-400" /> <span>{t.to || '—'}</span></span> },
    { key: 'driverName', wrap: true, label: 'Vehicle & driver', render: (t) => two(t.driverName || <span className="text-amber-600">Driver not assigned</span>, [t.vehicle, t.vehicleNumber].filter(Boolean).join(' · ')) },
    { key: 'guestIds', label: 'Guests', sortable: false, render: (t) => <span title={t.guestNames} className={cx('text-sm font-semibold', t.capacity && (t.guestIds?.length || 0) > t.capacity ? 'text-rose-600' : 'text-slate-800')}>{t.guestIds?.length || 0}{t.capacity ? <span className="font-normal text-slate-400"> / {t.capacity}</span> : ''}</span> },
  ],
  summary: (rows, env) => {
    const live = rows.filter((r) => r.status !== 'cancelled')
    const covered = new Set(live.filter((r) => r.type === 'pickup').flatMap((r) => r.guestIds || []))
    const needs = env.guests.filter((g) => g.pickupRequired && g.rsvp !== 'no')
    const open = needs.filter((g) => !covered.has(g.id)).length
    return [
      { label: 'Trips', value: live.length, hint: `${live.filter((r) => r.type === 'pickup').length} pick-ups · ${live.filter((r) => r.type === 'drop').length} drops` },
      { label: 'Guests moved', value: new Set(live.flatMap((r) => r.guestIds || [])).size },
      { label: 'Pick-ups unassigned', value: open, tone: open ? 'text-rose-600' : 'text-emerald-600', hint: `${needs.length} guests need pick-up` },
      { label: 'Transport cost', value: fmtMoney(sum(live, 'cost'), env.currency) },
    ]
  },
  actions: [
    { key: 'driver', show: (t) => !!t.driverPhone, open: (t, env) => ({ title: `Trip sheet → ${t.driverName || 'driver'}`, templates: TEMPLATES.driver, vars: tripVars(t, env), entity: 'transport', recipients: [{ id: `${t.id}-driver`, name: t.driverName || 'Driver', phone: t.driverPhone }] }) },
    {
      key: 'guests', text: 'Guests', show: (t) => (t.guestIds?.length || 0) > 0,
      open: (t, env) => {
        const ids = new Set(t.guestIds || [])
        return { title: `Notify ${ids.size} passengers`, templates: TEMPLATES.tripGuest, vars: tripVars(t, env), entity: 'guests', recipients: env.guests.filter((g) => ids.has(g.id)).map((g) => ({ id: g.id, name: g.name, phone: g.phone })) }
      },
    },
  ],
  csv: () => [
    { label: 'Type', key: 'type' }, { label: 'Date & time', key: 'dateTime' }, { label: 'From', key: 'from' }, { label: 'To', key: 'to' },
    { label: 'Vehicle', key: 'vehicle' }, { label: 'Vehicle no.', key: 'vehicleNumber' }, { label: 'Driver', key: 'driverName' }, { label: 'Driver phone', key: 'driverPhone' },
    { label: 'Seats', key: 'capacity' }, { label: 'Guests', key: 'guestNames' }, { label: 'Status', key: 'status' }, { label: 'Cost', key: 'cost' }, { label: 'Notes', key: 'notes' },
  ],
}

/* ---------------- Crew (production, management & all teams) ---------------- */
const crewVars = (m, env) => ({
  department: label(DEPARTMENTS, m.department) || 'event', role: m.role || 'crew member',
  callTime: m.callTime ? fmtDateTime(m.callTime) : 'to be confirmed', location: m.location || env.event.venue || 'the venue',
})
export const crewModule = {
  name: 'crew', title: 'Crew', singular: 'Crew member', icon: 'users',
  empty: 'Build your production, management, hospitality, logistics and décor teams with roles and call times.',
  searchKeys: ['name', 'role', 'phone', 'email', 'location', 'notes'],
  sort: { key: 'callTime', dir: 'asc' },
  statusField: 'status', statusOptions: CREW_STATUS,
  groupField: 'department', groupOptions: DEPARTMENTS, showEmptyGroups: false,
  defaults: () => ({ department: 'production', status: 'invited' }),
  fields: () => [
    { name: 'name', label: 'Full name', required: true },
    { name: 'department', label: 'Team / department', type: 'select', options: DEPARTMENTS, required: true },
    { name: 'role', label: 'Role', placeholder: 'Stage manager, Host, Runner…' },
    { name: 'status', label: 'Status', type: 'select', options: CREW_STATUS, required: true },
    { name: 'phone', label: 'Phone', type: 'tel' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'callTime', label: 'Call time', type: 'datetime-local' },
    { name: 'endTime', label: 'Shift ends', type: 'datetime-local' },
    { name: 'location', label: 'Report to', placeholder: 'Backstage door / Lobby desk', span: 2 },
    { name: 'notes', label: 'Duties & notes', type: 'textarea', span: 2 },
  ],
  columns: () => [
    { key: 'name', wrap: true, label: 'Name', render: (m) => two(m.name, m.role) },
    { key: 'department', label: 'Team', render: (m) => <OptionBadge list={DEPARTMENTS} value={m.department} /> },
    { key: 'callTime', label: 'Call time', render: (m) => (m.callTime ? fmtDateTime(m.callTime) : '—') },
    { key: 'phone', label: 'Phone', hideOnMobile: true },
  ],
  summary: (rows) => [
    { label: 'Crew', value: rows.length },
    { label: 'Confirmed', value: rows.filter((r) => ['confirmed', 'on_site'].includes(r.status)).length },
    { label: 'On site now', value: rows.filter((r) => r.status === 'on_site').length, tone: 'text-emerald-600' },
    { label: 'Teams', value: new Set(rows.map((r) => r.department)).size },
  ],
  actions: [{ key: 'wa', show: (m) => !!m.phone, open: (m, env) => ({ title: `WhatsApp ${m.name}`, templates: TEMPLATES.crew, vars: eventVars(env.event, env.org), entity: 'crew', recipients: [{ id: m.id, name: m.name, phone: m.phone, vars: crewVars(m, env) }] }) }],
  bulk: (rows, env) => ({ label: 'Message crew', title: `WhatsApp ${rows.filter((r) => r.phone).length} crew`, templates: TEMPLATES.crew, vars: eventVars(env.event, env.org), entity: 'crew', recipients: rows.filter((r) => r.phone).map((m) => ({ id: m.id, name: m.name, phone: m.phone, vars: crewVars(m, env) })) }),
  csv: () => [{ label: 'Name', key: 'name' }, { label: 'Team', key: 'department' }, { label: 'Role', key: 'role' }, { label: 'Phone', key: 'phone' }, { label: 'Email', key: 'email' }, { label: 'Call time', key: 'callTime' }, { label: 'Ends', key: 'endTime' }, { label: 'Report to', key: 'location' }, { label: 'Status', key: 'status' }, { label: 'Notes', key: 'notes' }],
}

/* ---------------- Schedule (run of show, tours, itinerary) ---------------- */
function Timeline(rows, { open }) {
  const days = {}
  rows.forEach((r) => { (days[r.date || 'Unscheduled'] ||= []).push(r) })
  const keys = Object.keys(days).sort((a, b) => (a === 'Unscheduled' ? 1 : b === 'Unscheduled' ? -1 : a.localeCompare(b)))
  return (
    <div className="divide-y divide-slate-900/[0.06]">
      {keys.map((k, di) => (
        <section key={k} className="px-4 py-4 sm:px-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <span className="rounded-lg bg-gradient-to-r from-indigo-500 to-violet-600 px-2 py-0.5 text-[11px] text-white shadow-glow">Day {k === 'Unscheduled' ? '–' : di + 1}</span>
            {k === 'Unscheduled' ? 'No date yet' : fmtDate(k, { weekday: 'long', month: 'long', day: 'numeric' })}
          </h3>
          <ol className="relative ml-2 space-y-2 border-l-2 border-indigo-500/20 pl-5">
            {[...days[k]].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')).map((r) => {
              const t = SCHEDULE_TYPES.find((x) => x.value === r.type)
              return (
                <li key={r.id} className="relative">
                  <span className={cx('absolute -left-[27px] top-3.5 h-3 w-3 rounded-full ring-4 ring-white/80', DOT[t?.color || 'slate'])} />
                  <button type="button" onClick={() => open(r)} className="flex w-full flex-col gap-1 rounded-xl border border-white/80 bg-white/60 px-3.5 py-2.5 text-left transition hover:bg-white sm:flex-row sm:items-center sm:gap-4">
                    <span className="w-28 shrink-0 text-xs font-bold text-indigo-700">{r.startTime || '—'}{r.endTime ? ` – ${r.endTime}` : ''}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{r.title}</span>
                      <span className="block truncate text-xs text-slate-500">{[r.location, r.owner && `Lead: ${r.owner}`].filter(Boolean).join(' · ') || ' '}</span>
                    </span>
                    {t && <Badge color={t.color} dot>{t.label}</Badge>}
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
export const scheduleModule = {
  name: 'schedule', title: 'Schedule', singular: 'Schedule item', icon: 'clipboard',
  empty: 'Lay out the run of show, sessions, meals, travel and guided tours — day by day.',
  searchKeys: ['title', 'location', 'owner', 'notes'],
  groupField: 'type', groupOptions: SCHEDULE_TYPES, showEmptyGroups: false,
  defaults: (env) => ({ type: 'session', date: (env.event.startDate || '').slice(0, 10) }),
  fields: () => [
    { name: 'title', label: 'Title', required: true, span: 2, placeholder: 'Welcome keynote / Old town walking tour' },
    { name: 'type', label: 'Type', type: 'select', options: SCHEDULE_TYPES, required: true },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'startTime', label: 'Starts', type: 'time' },
    { name: 'endTime', label: 'Ends', type: 'time' },
    { name: 'location', label: 'Location', placeholder: 'Main hall / Meeting point' },
    { name: 'owner', label: 'Lead / guide', placeholder: 'Who runs this?' },
    { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
  ],
  columns: () => [],
  renderList: Timeline,
  summary: (rows) => [
    { label: 'Items', value: rows.length },
    { label: 'Days', value: new Set(rows.map((r) => r.date).filter(Boolean)).size },
    { label: 'Tours', value: rows.filter((r) => r.type === 'tour').length },
    { label: 'Meals', value: rows.filter((r) => r.type === 'meal').length },
  ],
  csv: () => [{ label: 'Date', key: 'date' }, { label: 'Start', key: 'startTime' }, { label: 'End', key: 'endTime' }, { label: 'Title', key: 'title' }, { label: 'Type', key: 'type' }, { label: 'Location', key: 'location' }, { label: 'Lead', key: 'owner' }, { label: 'Notes', key: 'notes' }],
}

/* ---------------- Production & Décor ---------------- */
export const productionModule = {
  name: 'production', title: 'Production', singular: 'Item', icon: 'sparkles',
  empty: 'Track décor, stage, lighting, sound, florals and signage — from planned to installed.',
  searchKeys: ['item', 'area', 'vendorName', 'notes'],
  sort: { key: 'dueDate', dir: 'asc' },
  statusField: 'status', statusOptions: PRODUCTION_STATUS,
  groupField: 'category', groupOptions: PRODUCTION_CATEGORIES, showEmptyGroups: false,
  defaults: () => ({ category: 'decor', status: 'planned', quantity: 1 }),
  fields: (env) => [
    { name: 'item', label: 'Item', required: true, span: 2, placeholder: 'Floral arch / LED wall / Welcome standee' },
    { name: 'category', label: 'Category', type: 'select', options: PRODUCTION_CATEGORIES, required: true },
    { name: 'status', label: 'Status', type: 'select', options: PRODUCTION_STATUS, required: true },
    { name: 'quantity', label: 'Quantity', type: 'number', min: 0 },
    { name: 'area', label: 'Area / placement', placeholder: 'Entrance, Stage left…' },
    { name: 'vendorId', label: 'Vendor', type: 'select', options: env.vendors.map((v) => ({ value: v.id, label: v.name })) },
    { name: 'dueDate', label: 'Needed by', type: 'date' },
    { name: 'cost', label: 'Cost', type: 'number', min: 0, step: 'any' },
    { name: 'notes', label: 'Notes', type: 'textarea', span: 2, placeholder: 'Colours, sizes, references…' },
  ],
  prepare: (v, env) => ({ ...v, vendorName: env.vendors.find((x) => x.id === v.vendorId)?.name || '' }),
  columns: (env) => [
    { key: 'item', wrap: true, label: 'Item', render: (r) => two(r.item, [r.quantity > 1 && `×${r.quantity}`, r.area].filter(Boolean).join(' · ')) },
    { key: 'category', label: 'Category', render: (r) => <OptionBadge list={PRODUCTION_CATEGORIES} value={r.category} /> },
    { key: 'vendorName', label: 'Vendor', hideOnMobile: true },
    { key: 'dueDate', label: 'Needed by', render: (r) => (r.dueDate ? fmtDate(r.dueDate, { month: 'short', day: 'numeric' }) : '—') },
    { key: 'cost', label: 'Cost', hideOnMobile: true, render: (r) => (r.cost ? fmtMoney(r.cost, env.currency) : '—') },
  ],
  summary: (rows, env) => {
    const done = rows.filter((r) => ['installed', 'returned'].includes(r.status)).length
    return [
      { label: 'Items', value: rows.length },
      { label: 'Installed', value: rows.length ? `${Math.round((done / rows.length) * 100)}%` : '—', tone: 'text-emerald-600', hint: `${done} of ${rows.length}` },
      { label: 'Awaiting delivery', value: rows.filter((r) => r.status === 'ordered').length },
      { label: 'Production cost', value: fmtMoney(sum(rows, 'cost'), env.currency) },
    ]
  },
  csv: () => [{ label: 'Item', key: 'item' }, { label: 'Category', key: 'category' }, { label: 'Qty', key: 'quantity' }, { label: 'Area', key: 'area' }, { label: 'Vendor', key: 'vendorName' }, { label: 'Needed by', key: 'dueDate' }, { label: 'Status', key: 'status' }, { label: 'Cost', key: 'cost' }, { label: 'Notes', key: 'notes' }],
}

/* ---------------- Marketing ---------------- */
export const marketingModule = {
  name: 'marketing', title: 'Campaigns', singular: 'Campaign', icon: 'megaphone',
  empty: 'Plan promotion across social, email, WhatsApp, print, PR, influencers and ads.',
  searchKeys: ['title', 'owner', 'link', 'notes'],
  sort: { key: 'launchDate', dir: 'asc' },
  statusField: 'status', statusOptions: MARKETING_STATUS,
  groupField: 'channel', groupOptions: MARKETING_CHANNELS, showEmptyGroups: false,
  defaults: () => ({ channel: 'social', status: 'idea' }),
  fields: () => [
    { name: 'title', label: 'Campaign', required: true, span: 2, placeholder: 'Early-bird announcement reel' },
    { name: 'channel', label: 'Channel', type: 'select', options: MARKETING_CHANNELS, required: true },
    { name: 'status', label: 'Status', type: 'select', options: MARKETING_STATUS, required: true },
    { name: 'launchDate', label: 'Launch date', type: 'date' },
    { name: 'owner', label: 'Owner' },
    { name: 'budget', label: 'Budget', type: 'number', min: 0, step: 'any' },
    { name: 'target', label: 'Target reach', type: 'number', min: 0 },
    { name: 'link', label: 'Link', span: 2, placeholder: 'https://…' },
    { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
  ],
  columns: (env) => [
    { key: 'title', wrap: true, label: 'Campaign', render: (r) => two(r.title, r.owner) },
    { key: 'channel', label: 'Channel', render: (r) => <OptionBadge list={MARKETING_CHANNELS} value={r.channel} /> },
    { key: 'launchDate', label: 'Launch', render: (r) => (r.launchDate ? fmtDate(r.launchDate, { month: 'short', day: 'numeric' }) : '—') },
    { key: 'budget', label: 'Budget', hideOnMobile: true, render: (r) => (r.budget ? fmtMoney(r.budget, env.currency) : '—') },
    { key: 'link', label: 'Link', hideOnMobile: true, sortable: false, render: (r) => { const u = safeUrl(r.link); return u ? <a href={u} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-indigo-600 hover:underline">Open</a> : '—' } },
  ],
  summary: (rows, env) => [
    { label: 'Campaigns', value: rows.length },
    { label: 'Live now', value: rows.filter((r) => r.status === 'live').length, tone: 'text-emerald-600' },
    { label: 'Target reach', value: fmtNumber(sum(rows, 'target')) },
    { label: 'Marketing budget', value: fmtMoney(sum(rows, 'budget'), env.currency) },
  ],
  csv: () => [{ label: 'Campaign', key: 'title' }, { label: 'Channel', key: 'channel' }, { label: 'Status', key: 'status' }, { label: 'Launch', key: 'launchDate' }, { label: 'Owner', key: 'owner' }, { label: 'Budget', key: 'budget' }, { label: 'Target reach', key: 'target' }, { label: 'Link', key: 'link' }, { label: 'Notes', key: 'notes' }],
}
