import { useMemo, useState } from 'react'
import { Badge, Button, Card, EmptyState, Segmented, cx } from '../../components/ui'
import DataTable from '../../components/DataTable'
import Icon from '../../components/Icon'
import { ARRIVAL_MODES, TRIP_TYPES } from '../../lib/schema'
import { fmtDate } from '../../lib/format'

const modeLabel = (m) => ARRIVAL_MODES.find((x) => x.value === m)?.label || ''
const placeFor = (mode) => (mode === 'flight' ? 'Airport' : mode === 'train' ? 'Railway station' : mode === 'bus' ? 'Bus terminal' : '')
const nights = (a, b) => {
  if (!a || !b) return null
  const n = Math.round((new Date(`${b}T00:00`) - new Date(`${a}T00:00`)) / 86400000)
  return n > 0 ? n : null
}

/**
 * Hospitality desk: arrivals & pick-ups, departures & drops, rooms, special requests.
 * Built on top of guest records; trips come from the Transport module.
 */
export default function Hospitality({ event, guests, trips, canWrite, onEditGuest, onCreateTrip }) {
  const [view, setView] = useState('arrivals')
  const [picked, setPicked] = useState([])
  const active = guests.filter((g) => g.rsvp !== 'no')

  const tripOf = useMemo(() => {
    const m = {}
    trips.filter((t) => t.status !== 'cancelled').forEach((t) => (t.guestIds || []).forEach((id) => { (m[`${t.type}:${id}`] ||= []).push(t) }))
    return m
  }, [trips])

  const arrivals = active.filter((g) => g.arrivalDate || g.pickupRequired).sort((a, b) => `${a.arrivalDate}${a.arrivalTime}`.localeCompare(`${b.arrivalDate}${b.arrivalTime}`))
  const departures = active.filter((g) => g.departureDate || g.dropRequired).sort((a, b) => `${a.departureDate}${a.departureTime}`.localeCompare(`${b.departureDate}${b.departureTime}`))
  const staying = active.filter((g) => g.hotel)
  const special = active.filter((g) => g.dietary || g.accessibility)
  const pickupsOpen = active.filter((g) => g.pickupRequired && !tripOf[`pickup:${g.id}`])
  const dropsOpen = active.filter((g) => g.dropRequired && !tripOf[`drop:${g.id}`])

  const dietMap = {}
  special.forEach((g) => g.dietary && g.dietary.split(/[,/]/).map((x) => x.trim()).filter(Boolean).forEach((d) => { const k = d[0].toUpperCase() + d.slice(1).toLowerCase(); dietMap[k] = (dietMap[k] || 0) + 1 }))
  const dietCounts = Object.entries(dietMap).sort((a, b) => b[1] - a[1])

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const switchView = (v) => { setView(v); setPicked([]) }

  const createTrip = (type) => {
    const list = guests.filter((g) => picked.includes(g.id))
    const first = list[0] || {}
    const date = type === 'pickup' ? first.arrivalDate : first.departureDate
    const time = (type === 'pickup' ? first.arrivalTime : first.departureTime) || '10:00'
    const hub = placeFor(type === 'pickup' ? first.arrivalMode : '')
    const stay = first.hotel || event.venue || ''
    onCreateTrip({
      type, guestIds: list.map((g) => g.id), dateTime: date ? `${date}T${/^\d{2}:\d{2}$/.test(time) ? time : '10:00'}` : '',
      from: type === 'pickup' ? hub : stay, to: type === 'pickup' ? stay : '', status: 'scheduled',
    })
    setPicked([])
  }

  const pickCol = (kind) => ({
    key: '_pick', label: '', sortable: false, className: 'w-10',
    render: (g) => {
      const open = kind === 'pickup' ? g.pickupRequired && !tripOf[`pickup:${g.id}`] : g.dropRequired && !tripOf[`drop:${g.id}`]
      if (!canWrite || !open) return null
      return <input type="checkbox" className="h-4 w-4 rounded" checked={picked.includes(g.id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(g.id)} aria-label={`Select ${g.name}`} />
    },
  })
  const transportCell = (g, kind) => {
    const t = tripOf[`${kind}:${g.id}`]?.[0]
    if (t) return <Badge color="emerald" dot>{TRIP_TYPES.find((x) => x.value === kind)?.label} · {t.driverName || 'assigned'}</Badge>
    if (kind === 'pickup' ? g.pickupRequired : g.dropRequired) return <Badge color="rose" dot>Needs {kind === 'pickup' ? 'pick-up' : 'drop'}</Badge>
    return <span className="text-xs text-slate-400">Own transport</span>
  }

  const travelCols = (kind) => [
    pickCol(kind),
    { key: 'name', label: 'Guest', render: (g) => <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{g.name}</p><p className="truncate text-xs text-slate-500">{g.phone || g.email || '—'}</p></div> },
    {
      key: kind === 'pickup' ? 'arrivalDate' : 'departureDate', label: kind === 'pickup' ? 'Arrives' : 'Departs',
      render: (g) => { const d = kind === 'pickup' ? g.arrivalDate : g.departureDate; const t = kind === 'pickup' ? g.arrivalTime : g.departureTime; return d ? `${fmtDate(d, { month: 'short', day: 'numeric' })}${t ? ` · ${t}` : ''}` : <span className="text-amber-600">Date missing</span> },
    },
    { key: 'travelNumber', label: 'Travel', render: (g) => [modeLabel(g.arrivalMode), g.travelNumber].filter(Boolean).join(' · ') || '—' },
    { key: 'hotel', label: 'Staying at', hideOnMobile: true, render: (g) => g.hotel || '—' },
    { key: '_t', label: 'Transport', sortable: false, render: (g) => transportCell(g, kind) },
  ]

  const roomCols = [
    { key: 'name', label: 'Guest', render: (g) => <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{g.name}</p><p className="truncate text-xs text-slate-500">{g.plusOnes ? `+${g.plusOnes} guest${g.plusOnes > 1 ? 's' : ''}` : 'Single'}</p></div> },
    { key: 'hotel', label: 'Hotel' },
    { key: 'roomNumber', label: 'Room', render: (g) => g.roomNumber || <span className="text-amber-600">Not assigned</span> },
    { key: 'checkIn', label: 'Check-in', render: (g) => (g.checkIn ? fmtDate(g.checkIn, { month: 'short', day: 'numeric' }) : '—') },
    { key: 'checkOut', label: 'Check-out', render: (g) => (g.checkOut ? fmtDate(g.checkOut, { month: 'short', day: 'numeric' }) : '—') },
    { key: '_n', label: 'Nights', sortable: false, render: (g) => nights(g.checkIn, g.checkOut) ?? '—' },
  ]
  const specialCols = [
    { key: 'name', label: 'Guest', render: (g) => <p className="font-semibold text-slate-900">{g.name}</p> },
    { key: 'dietary', label: 'Dietary', render: (g) => g.dietary || '—' },
    { key: 'accessibility', label: 'Accessibility / needs', render: (g) => g.accessibility || '—' },
    { key: 'hotel', label: 'Staying at', hideOnMobile: true, render: (g) => g.hotel || '—' },
  ]

  const views = {
    arrivals: { rows: arrivals, cols: travelCols('pickup'), empty: 'No arrivals yet. Add arrival details to guests (or let them fill it in on their RSVP page).' },
    departures: { rows: departures, cols: travelCols('drop'), empty: 'No departures yet. Add departure details to guests who need a drop.' },
    rooms: { rows: staying, cols: roomCols, empty: 'No hotel stays yet. Add a hotel and room to guests in their profile.' },
    special: { rows: special, cols: specialCols, empty: 'No dietary or accessibility requests recorded.' },
  }
  const cur = views[view]
  const hotels = [...new Set(staying.map((g) => g.hotel))]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Arriving guests', arrivals.length, `${active.filter((g) => g.arrivalMode === 'flight').length} by flight`, ''],
          ['Pick-ups unassigned', pickupsOpen.length, `${dropsOpen.length} drops unassigned`, pickupsOpen.length ? 'text-rose-600' : 'text-emerald-600'],
          ['Hotel stays', staying.length, `${hotels.length} hotel${hotels.length === 1 ? '' : 's'} · ${staying.filter((g) => !g.roomNumber).length} without room`, ''],
          ['Special requests', special.length, dietCounts.slice(0, 2).map(([k, n]) => `${k} ×${n}`).join(' · ') || 'None', ''],
        ].map(([l, v, h, tone]) => (
          <Card key={l} className="p-4">
            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500">{l}</p>
            <p className={cx('mt-1 text-xl font-extrabold tracking-tight', tone || 'text-slate-900')}>{v}</p>
            <p className="truncate text-xs text-slate-500">{h}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-900/[0.06] p-4 lg:flex-row lg:items-center">
          <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
            <Segmented value={view} onChange={switchView} options={[
              { value: 'arrivals', label: `Arrivals · ${arrivals.length}` }, { value: 'departures', label: `Departures · ${departures.length}` },
              { value: 'rooms', label: `Rooms · ${staying.length}` }, { value: 'special', label: `Requests · ${special.length}` },
            ]} />
          </div>
          {(view === 'arrivals' || view === 'departures') && canWrite && (
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <span className="text-xs text-slate-500">{picked.length ? `${picked.length} selected` : 'Tick guests to group them into a trip'}</span>
              <Button size="sm" icon="truck" disabled={!picked.length} onClick={() => createTrip(view === 'arrivals' ? 'pickup' : 'drop')}>
                Create {view === 'arrivals' ? 'pick-up' : 'drop'}
              </Button>
            </div>
          )}
        </div>
        {view === 'special' && dietCounts.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-900/[0.06] px-4 py-3">
            {dietCounts.map(([k, n]) => <Badge key={k} color="amber">{k} · {n}</Badge>)}
          </div>
        )}
        {cur.rows.length === 0
          ? <EmptyState icon={view === 'rooms' ? 'bed' : view === 'special' ? 'sparkles' : 'truck'} title="Nothing here yet" description={cur.empty} />
          : <DataTable columns={cur.cols} rows={cur.rows} onRowClick={onEditGuest} />}
      </Card>
      <p className="flex items-start gap-1.5 text-xs text-slate-500"><Icon name="bolt" className="mt-0.5 h-3.5 w-3.5 shrink-0" />Tap a guest to edit travel, room or dietary details. Guests can also fill these in themselves from their RSVP link.</p>
    </div>
  )
}
