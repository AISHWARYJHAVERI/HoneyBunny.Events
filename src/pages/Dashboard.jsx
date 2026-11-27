import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCollection, isUpcoming, sortBy } from '../lib/db'
import { EVENT_STATUS, LEAD_STAGES, PRIORITIES } from '../lib/schema'
import { fmtDateTime, fmtMoney, fmtNumber, fmtShortDate, localDateStr, timeAgo } from '../lib/format'
import { Badge, Card, EmptyState, OptionBadge, PageHeader, PageLoader, ProgressBar, StatCard, Button, DOT, cx } from '../components/ui'
import Icon from '../components/Icon'

export default function Dashboard() {
  const { orgId, name, currency, role, user } = useAuth()
  const events = useCollection(orgId, 'events', { order: 'startDate', dir: 'asc' })
  const leads = useCollection(orgId, 'leads')
  const tasks = useCollection(orgId, 'tasks', { order: 'dueDate', dir: 'asc' })
  const guests = useCollection(orgId, 'guests')
  const expenses = useCollection(orgId, 'expenses')
  const activity = useCollection(orgId, 'activity', { max: 8 })

  const s = useMemo(() => {
    const upcoming = events.data.filter((e) => isUpcoming(e.startDate) && e.status !== 'cancelled' && e.status !== 'completed')
    const openLeads = leads.data.filter((l) => !['won', 'lost'].includes(l.stage))
    const won = leads.data.filter((l) => l.stage === 'won')
    const today = localDateStr()
    const openTasks = tasks.data.filter((t) => t.status !== 'done')
    const overdue = openTasks.filter((t) => t.dueDate && t.dueDate < today)
    const mine = openTasks.filter((t) => t.assigneeId === user.uid)
    const attending = guests.data.filter((g) => g.rsvp === 'yes').length
    const spentByEvent = {}
    expenses.data.forEach((x) => { spentByEvent[x.eventId] = (spentByEvent[x.eventId] || 0) + (Number(x.amount) || 0) })
    const guestsByEvent = {}
    guests.data.forEach((g) => { guestsByEvent[g.eventId] = (guestsByEvent[g.eventId] || 0) + 1 })
    const byStage = LEAD_STAGES.map((st) => ({ ...st, count: leads.data.filter((l) => (l.stage || 'new') === st.value).length, amount: leads.data.filter((l) => (l.stage || 'new') === st.value).reduce((a, l) => a + (Number(l.value) || 0), 0) }))
    const byStatus = EVENT_STATUS.map((st) => ({ ...st, count: events.data.filter((e) => (e.status || 'planning') === st.value).length }))
    return {
      upcoming, openLeads, won, openTasks, overdue, mine, attending, spentByEvent, guestsByEvent, byStage, byStatus,
      pipelineValue: openLeads.reduce((a, l) => a + (Number(l.value) || 0), 0),
      wonValue: won.reduce((a, l) => a + (Number(l.value) || 0), 0),
      winRate: won.length + leads.data.filter((l) => l.stage === 'lost').length ? Math.round((won.length / (won.length + leads.data.filter((l) => l.stage === 'lost').length)) * 100) : null,
      dueSoon: sortBy(openTasks.filter((t) => t.dueDate), 'dueDate').slice(0, 6),
    }
  }, [events.data, leads.data, tasks.data, guests.data, expenses.data, user.uid])

  if (events.loading || leads.loading || tasks.loading) return <PageLoader />
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const maxStage = Math.max(1, ...s.byStage.map((x) => x.count))
  const isEmpty = !events.data.length && !leads.data.length

  return (
    <div>
      <PageHeader title={`${greet}, ${name.split(' ')[0]}`} subtitle="Here’s what’s happening across your events today."
        actions={role !== 'viewer' && <><Link to="/pipeline"><Button variant="secondary" icon="funnel">New lead</Button></Link><Link to="/events?new=1"><Button icon="plus">New event</Button></Link></>} />

      {isEmpty && (
        <Card className="relative mb-6 overflow-hidden !border-0">
          <div className="flex flex-col gap-4 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Let’s set up your workspace</h2>
              <p className="mt-1 text-sm text-indigo-100">Create your first event, add contacts and vendors, and invite your team.</p>
            </div>
            <div className="flex gap-2">
              <Link to="/team"><Button variant="secondary">Invite team</Button></Link>
              <Link to="/events?new=1"><Button variant="secondary" className="!text-indigo-700">Create event</Button></Link>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Upcoming events" value={fmtNumber(s.upcoming.length)} icon="ticket" hint={`${events.data.length} total`} />
        <StatCard label="Confirmed guests" value={fmtNumber(s.attending)} icon="users" tone="emerald" hint={`${guests.data.length} invited`} />
        <StatCard label="Open pipeline" value={fmtMoney(s.pipelineValue, currency)} icon="funnel" tone="violet" hint={`${s.openLeads.length} open leads`} />
        <StatCard label="Won revenue" value={fmtMoney(s.wonValue, currency)} icon="money" tone="amber" hint={s.winRate === null ? 'No closed leads yet' : `${s.winRate}% win rate`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-900/[0.06] px-5 py-4">
            <h2 className="font-semibold text-slate-900">Upcoming events</h2>
            <Link to="/events" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">View all</Link>
          </div>
          {s.upcoming.length === 0 ? (
            <EmptyState icon="ticket" title="No upcoming events" description="Create an event to start planning." />
          ) : (
            <ul className="divide-y divide-slate-900/[0.06]">
              {s.upcoming.slice(0, 5).map((e) => {
                const spent = s.spentByEvent[e.id] || 0
                return (
                  <li key={e.id}>
                    <Link to={`/events/${e.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-white/55">
                      <DateTile date={e.startDate} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="truncate font-semibold text-slate-900">{e.name}</p>
                          <OptionBadge list={EVENT_STATUS} value={e.status} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{fmtDateTime(e.startDate)}{e.venue ? ` · ${e.venue}` : ''}</p>
                      </div>
                      <div className="hidden w-36 shrink-0 2xl:block">
                        <div className="mb-1 flex justify-between text-[11px] text-slate-500"><span>{s.guestsByEvent[e.id] || 0}{e.capacity ? ` / ${e.capacity}` : ''} guests</span><span>{e.budget ? `${Math.round((spent / e.budget) * 100)}% budget` : ''}</span></div>
                        <ProgressBar value={spent} max={e.budget || 0} />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-slate-900/[0.06] px-5 py-4">
            <h2 className="font-semibold text-slate-900">Tasks due</h2>
            <div className="flex items-center gap-2">
              {s.overdue.length > 0 && <Badge color="rose">{s.overdue.length} overdue</Badge>}
              <Link to="/tasks" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">All</Link>
            </div>
          </div>
          {s.dueSoon.length === 0 ? (
            <EmptyState icon="checkCircle" title="You’re all caught up" description="No open tasks with due dates." />
          ) : (
            <ul className="divide-y divide-slate-900/[0.06]">
              {s.dueSoon.map((t) => {
                const late = t.dueDate < localDateStr()
                return (
                  <li key={t.id} className="flex items-start gap-3 px-5 py-3">
                    <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', DOT[PRIORITIES.find((p) => p.value === t.priority)?.color || 'slate'])} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">{t.title}</p>
                      <p className="truncate text-xs text-slate-500">{t.eventName || 'General'}{t.assigneeName ? ` · ${t.assigneeName}` : ''}</p>
                    </div>
                    <span className={cx('whitespace-nowrap text-xs', late ? 'font-semibold text-rose-600' : 'text-slate-500')}>{fmtShortDate(t.dueDate)}</span>
                  </li>
                )
              })}
            </ul>
          )}
          {s.mine.length > 0 && <p className="border-t border-slate-900/[0.06] px-5 py-2.5 text-xs text-slate-500">{s.mine.length} open task{s.mine.length > 1 ? 's' : ''} assigned to you</p>}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <Card className="p-5">
          <h2 className="font-semibold text-slate-900">Sales pipeline</h2>
          <p className="text-xs text-slate-500">Leads by stage</p>
          <div className="mt-4 space-y-3">
            {s.byStage.map((st) => (
              <div key={st.value}>
                <div className="mb-1 flex justify-between text-xs"><span className="font-medium text-slate-700">{st.label}</span><span className="text-slate-500">{st.count} · {fmtMoney(st.amount, currency)}</span></div>
                <div className="h-2 rounded-full bg-slate-900/[0.07]"><div className={cx('h-2 rounded-full transition-all duration-500', DOT[st.color])} style={{ width: `${(st.count / maxStage) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold text-slate-900">Events by status</h2>
          <p className="text-xs text-slate-500">{events.data.length} events in total</p>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-900/[0.07]">
            {s.byStatus.filter((x) => x.count).map((x) => <div key={x.value} className={DOT[x.color]} style={{ width: `${(x.count / Math.max(1, events.data.length)) * 100}%` }} title={`${x.label}: ${x.count}`} />)}
          </div>
          <ul className="mt-4 space-y-2">
            {s.byStatus.map((x) => (
              <li key={x.value} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600"><span className={cx('h-2.5 w-2.5 rounded-sm', DOT[x.color])} />{x.label}</span>
                <span className="font-semibold text-slate-900">{x.count}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <div className="border-b border-slate-900/[0.06] px-5 py-4"><h2 className="font-semibold text-slate-900">Recent activity</h2></div>
          {activity.data.length === 0 ? (
            <EmptyState icon="bolt" title="No activity yet" />
          ) : (
            <ul className="divide-y divide-slate-900/[0.06]">
              {activity.data.map((a) => (
                <li key={a.id} className="flex gap-3 px-5 py-3 text-sm">
                  <Icon name={a.action === 'deleted' ? 'trash' : a.action === 'created' ? 'plus' : 'pencil'} className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <p className="truncate text-slate-700"><b className="font-medium text-slate-900">{a.actorName}</b> {a.action.replace('_', ' ')} {a.entity.replace(/s$/, '')} <span className="text-slate-900">{a.label}</span></p>
                    <p className="text-xs text-slate-400">{timeAgo(a.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

export function DateTile({ date }) {
  const d = date ? new Date(date.length === 10 ? `${date}T00:00` : date) : null
  const ok = d && !Number.isNaN(d.getTime())
  return (
    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-white bg-white/80 text-slate-900 shadow-md shadow-indigo-900/10">
      <span className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 py-0.5 text-center text-[9px] font-bold uppercase leading-none text-white">{ok ? d.toLocaleDateString(undefined, { month: 'short' }) : '—'}</span>
      <span className="flex-1 pt-0.5 text-lg font-extrabold leading-tight">{ok ? d.getDate() : '?'}</span>
    </div>
  )
}
