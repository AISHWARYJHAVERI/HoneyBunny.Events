import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { updateRecord, useCollection } from '../lib/db'
import { can, EVENT_STATUS, PRIORITIES } from '../lib/schema'
import { fmtDate, localDateStr, parseLocal } from '../lib/format'
import { Badge, Button, Card, DOT, EmptyState, OptionBadge, PageHeader, PageLoader, Toggle, cx, useToast } from '../components/ui'
import Icon from '../components/Icon'

const CHIP = {
  slate: 'bg-slate-500/15 text-slate-700 hover:bg-slate-500/25', blue: 'bg-blue-500/15 text-blue-800 hover:bg-blue-500/25', amber: 'bg-amber-400/25 text-amber-900 hover:bg-amber-400/40',
  emerald: 'bg-emerald-500/15 text-emerald-800 hover:bg-emerald-500/25', rose: 'bg-rose-500/15 text-rose-800 line-through hover:bg-rose-500/25',
}
const colorOf = (status) => EVENT_STATUS.find((s) => s.value === status)?.color || 'slate'

export default function CalendarPage() {
  const { orgId, role, ctx } = useAuth()
  const toast = useToast()
  const w = can(role, 'write')
  const events = useCollection(orgId, 'events')
  const tasks = useCollection(orgId, 'tasks')
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  // Remembered per browser so the calendar opens the way you left it.
  const [showTasks, setShowTasks] = useState(() => localStorage.getItem('calendar.showTasks') !== '0')
  useEffect(() => { localStorage.setItem('calendar.showTasks', showTasks ? '1' : '0') }, [showTasks])
  const today = localDateStr()
  const [selected, setSelected] = useState(today)

  const byDay = useMemo(() => {
    const m = {}
    const add = (k, item) => { (m[k] ||= []).push(item) }
    events.data.forEach((e) => {
      const s = parseLocal(e.startDate); if (!s) return
      const end = parseLocal(e.endDate) || s
      const d = new Date(s.getFullYear(), s.getMonth(), s.getDate())
      let guard = 0
      while (d <= end && guard++ < 62) { add(localDateStr(d), { kind: 'event', ...e }); d.setDate(d.getDate() + 1) }
    })
    if (showTasks) tasks.data.forEach((t) => { if (t.dueDate && t.status !== 'done') add(t.dueDate, { kind: 'task', ...t }) })
    return m
  }, [events.data, tasks.data, showTasks])

  if (events.loading) return <PageLoader />

  const first = new Date(cursor)
  const startOffset = (first.getDay() + 6) % 7 // Monday first
  const gridStart = new Date(first); gridStart.setDate(1 - startOffset)
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(gridStart); d.setDate(gridStart.getDate() + i); return d })
  const shift = (n) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1))
  const goToday = () => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); setSelected(today) }
  const agenda = byDay[selected] || []
  const monthKey = localDateStr(cursor).slice(0, 7)
  const monthTasks = tasks.data.filter((t) => t.dueDate && t.status !== 'done' && t.dueDate.startsWith(monthKey)).length
  const completeTask = async (t) => {
    try { await updateRecord(ctx, 'tasks', t.id, { status: 'done' }, { label: t.title }); toast.success(`“${t.title}” marked done`) } catch (e) { toast.error(e) }
  }

  return (
    <div>
      <PageHeader title="Calendar" subtitle="All events and task deadlines at a glance"
        actions={(
          <>
            <Toggle checked={showTasks} onChange={setShowTasks} label="Task deadlines" count={monthTasks}
              title={showTasks ? 'Hide open task due dates from the calendar' : 'Show open task due dates on the calendar'} />
            <Button variant="secondary" onClick={goToday}>Today</Button>
          </>
        )} />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-900/[0.06] px-4 py-3 sm:px-5">
            <h2 className="text-lg font-bold text-slate-900">{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            <div className="glass flex rounded-xl p-1">
              <button type="button" onClick={() => shift(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white" aria-label="Previous month"><Icon name="chevronLeft" className="h-4 w-4" strokeWidth={2.2} /></button>
              <button type="button" onClick={() => shift(1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white" aria-label="Next month"><Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.2} /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-900/[0.06] bg-white/30 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-2"><span className="sm:hidden">{d[0]}</span><span className="hidden sm:inline">{d}</span></div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d, i) => {
              const k = localDateStr(d)
              const inMonth = d.getMonth() === cursor.getMonth()
              const items = byDay[k] || []
              const isSel = k === selected
              return (
                <div key={k} onClick={() => setSelected(k)}
                  className={cx('min-h-14 cursor-pointer border-slate-900/[0.06] p-1 transition sm:min-h-28 sm:p-1.5', i % 7 !== 6 && 'border-r', i < 35 && 'border-b',
                    !inMonth && 'bg-slate-900/[0.025]', isSel ? 'bg-indigo-500/[0.08]' : 'hover:bg-white/40')}>
                  <div className={cx('mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold sm:mx-0',
                    k === today ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow' : isSel ? 'bg-white text-indigo-700 shadow-sm' : inMonth ? 'text-slate-700' : 'text-slate-400')}>{d.getDate()}</div>
                  {/* phones: dots */}
                  <div className="flex flex-wrap justify-center gap-0.5 sm:hidden">
                    {items.slice(0, 4).map((it) => <span key={`${it.kind}-${it.id}`} className={cx('h-1.5 w-1.5 rounded-full', it.kind === 'event' ? DOT[colorOf(it.status)] : 'bg-violet-400')} />)}
                  </div>
                  {/* tablet+: chips */}
                  <div className="hidden space-y-1 sm:block">
                    {items.slice(0, 3).map((it) => (
                      it.kind === 'event' ? (
                        <Link key={`e-${it.id}`} to={`/events/${it.id}`} title={it.name} onClick={(e) => e.stopPropagation()}
                          className={cx('block truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition', CHIP[colorOf(it.status)])}>
                          {it.name}
                        </Link>
                      ) : (
                        <Link key={`t-${it.id}`} to={it.eventId ? `/events/${it.eventId}` : '/tasks'} title={`Task: ${it.title}`} onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[11px] text-slate-600 hover:bg-white/60">
                          <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', it.dueDate < today ? 'bg-rose-500' : 'bg-violet-500')} /><span className="truncate">{it.title}</span>
                        </Link>
                      )
                    ))}
                    {items.length > 3 && <p className="px-1.5 text-[11px] font-medium text-slate-400">+{items.length - 3} more</p>}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="h-fit overflow-hidden">
          <div className="border-b border-slate-900/[0.06] px-5 py-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">{selected === today ? 'Today' : 'Selected day'}</p>
            <h2 className="font-bold text-slate-900">{fmtDate(selected, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
          </div>
          {agenda.length === 0 ? <EmptyState icon="calendar" title="Nothing scheduled" description={showTasks ? 'No events or open task deadlines on this day.' : 'No events on this day. Turn on “Task deadlines” to also see tasks due.'} /> : (
            <ul className="divide-y divide-slate-900/[0.06]">
              {agenda.map((it) => it.kind === 'event' ? (
                <li key={`event-${it.id}`}>
                  <Link to={`/events/${it.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-white/55">
                    <span className={cx('h-9 w-1 shrink-0 rounded-full', DOT[colorOf(it.status)])} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{it.name}</p>
                      <p className="truncate text-xs text-slate-500">{it.venue || 'Event'}</p>
                    </div>
                    <OptionBadge list={EVENT_STATUS} value={it.status} />
                  </Link>
                </li>
              ) : (
                <li key={`task-${it.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-white/55">
                  <button type="button" disabled={!w} onClick={() => completeTask(it)} title={w ? 'Mark as done' : 'View only'} aria-label={`Mark ${it.title} as done`}
                    className="group flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-violet-400 text-transparent transition hover:border-emerald-500 hover:bg-emerald-500 hover:text-white disabled:cursor-default disabled:opacity-50 disabled:hover:border-violet-400 disabled:hover:bg-transparent">
                    <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />
                  </button>
                  <Link to={it.eventId ? `/events/${it.eventId}` : '/tasks'} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{it.title}</p>
                    <p className="truncate text-xs text-slate-500">{it.eventName || 'General'}{it.assigneeName ? ` · ${it.assigneeName}` : ' · Unassigned'}</p>
                  </Link>
                  {it.dueDate < today ? <Badge color="rose" dot>Overdue</Badge> : <OptionBadge list={PRIORITIES} value={it.priority} />}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
        {EVENT_STATUS.map((s) => <span key={s.value} className="flex items-center gap-1.5"><span className={cx('h-2.5 w-2.5 rounded-full', DOT[s.color])} />{s.label}</span>)}
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-violet-400" />Task due</span>
      </div>
    </div>
  )
}
