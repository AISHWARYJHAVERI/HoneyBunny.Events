import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCollection } from '../lib/db'
import { EVENT_STATUS } from '../lib/schema'
import { localDateStr, parseLocal } from '../lib/format'
import { Button, Card, PageHeader, PageLoader, cx } from '../components/ui'
import Icon from '../components/Icon'

const CHIP = {
  slate: 'bg-slate-100 text-slate-700 hover:bg-slate-200', blue: 'bg-blue-100 text-blue-800 hover:bg-blue-200', amber: 'bg-amber-100 text-amber-900 hover:bg-amber-200',
  emerald: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200', rose: 'bg-rose-100 text-rose-800 line-through hover:bg-rose-200',
}

export default function CalendarPage() {
  const { orgId } = useAuth()
  const events = useCollection(orgId, 'events')
  const tasks = useCollection(orgId, 'tasks')
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [showTasks, setShowTasks] = useState(true)
  const today = localDateStr()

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

  return (
    <div>
      <PageHeader title="Calendar" subtitle="All events and task deadlines at a glance"
        actions={(
          <>
            <label className="mr-2 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={showTasks} onChange={(e) => setShowTasks(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" /> Show tasks
            </label>
            <Button variant="secondary" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)) }}>Today</Button>
            <div className="flex">
              <button type="button" onClick={() => shift(-1)} className="rounded-l-lg bg-white px-2.5 py-2 ring-1 ring-slate-300 hover:bg-slate-50" aria-label="Previous month"><Icon name="chevronLeft" className="h-4 w-4" /></button>
              <button type="button" onClick={() => shift(1)} className="-ml-px rounded-r-lg bg-white px-2.5 py-2 ring-1 ring-slate-300 hover:bg-slate-50" aria-label="Next month"><Icon name="chevronRight" className="h-4 w-4" /></button>
            </div>
          </>
        )} />
      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5"><h2 className="text-lg font-semibold text-slate-900">{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2></div>
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const k = localDateStr(d)
            const inMonth = d.getMonth() === cursor.getMonth()
            const items = byDay[k] || []
            return (
              <div key={k} className={cx('min-h-24 border-slate-100 p-1.5 sm:min-h-28', i % 7 !== 6 && 'border-r', i < 35 && 'border-b', !inMonth && 'bg-slate-50/60')}>
                <div className={cx('mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium', k === today ? 'bg-indigo-600 text-white' : inMonth ? 'text-slate-700' : 'text-slate-400')}>{d.getDate()}</div>
                <div className="space-y-1">
                  {items.slice(0, 3).map((it) => (
                    it.kind === 'event' ? (
                      <Link key={`e-${it.id}`} to={`/events/${it.id}`} title={it.name}
                        className={cx('block truncate rounded px-1.5 py-0.5 text-[11px] font-medium', CHIP[EVENT_STATUS.find((s) => s.value === it.status)?.color || 'slate'])}>
                        {it.name}
                      </Link>
                    ) : (
                      <Link key={`t-${it.id}`} to={it.eventId ? `/events/${it.eventId}` : '/tasks'} title={`Task: ${it.title}`}
                        className="flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100">
                        <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', it.dueDate < today ? 'bg-rose-500' : 'bg-violet-500')} /><span className="truncate">{it.title}</span>
                      </Link>
                    )
                  ))}
                  {items.length > 3 && <p className="px-1.5 text-[11px] text-slate-400">+{items.length - 3} more</p>}
                </div>
              </div>
            )
          })}
        </div>
      </Card>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
        {EVENT_STATUS.map((s) => <span key={s.value} className="flex items-center gap-1.5"><span className={cx('h-2.5 w-2.5 rounded-sm', CHIP[s.color].split(' ')[0])} />{s.label}</span>)}
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-violet-500" />Task due</span>
      </div>
    </div>
  )
}
