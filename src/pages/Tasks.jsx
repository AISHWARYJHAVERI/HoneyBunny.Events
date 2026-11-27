import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createRecord, deleteRecord, updateRecord, useCollection } from '../lib/db'
import { can, PRIORITIES, TASK_STATUS } from '../lib/schema'
import { fmtDate, localDateStr } from '../lib/format'
import { Badge, Button, Card, ConfirmDialog, EmptyState, OptionBadge, PageHeader, PageLoader, SearchInput, Segmented, Select, cx, useToast, DOT } from '../components/ui'
import { FormModal } from '../components/EntityForm'
import Icon from '../components/Icon'

export function taskFields(events = [], members = []) {
  return [
    { name: 'title', label: 'Task', required: true, span: 2, placeholder: 'Confirm catering menu' },
    { name: 'eventId', label: 'Event', type: 'select', span: 2, options: events.map((e) => ({ value: e.id, label: e.name })), placeholder: 'General (no event)' },
    { name: 'assigneeId', label: 'Assignee', type: 'select', options: members.map((m) => ({ value: m.uid || m.id, label: m.displayName || m.email })), placeholder: 'Unassigned' },
    { name: 'dueDate', label: 'Due date', type: 'date' },
    { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES, default: 'medium', required: true },
    { name: 'status', label: 'Status', type: 'select', options: TASK_STATUS, default: 'todo', required: true },
    { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
  ]
}

export function withTaskNames(values, events, members) {
  const ev = events.find((e) => e.id === values.eventId)
  const m = members.find((x) => (x.uid || x.id) === values.assigneeId)
  return { ...values, eventName: ev ? ev.name : '', assigneeName: m ? (m.displayName || m.email) : '' }
}

export default function Tasks() {
  const { orgId, role, ctx, user } = useAuth()
  const toast = useToast()
  const tasks = useCollection(orgId, 'tasks')
  const events = useCollection(orgId, 'events', { order: 'startDate', dir: 'desc' })
  const members = useCollection(orgId, 'members', { queryOrder: 'joinedAt', order: 'displayName', dir: 'asc' })
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('all')
  const [status, setStatus] = useState('open')
  const [eventId, setEventId] = useState('')
  const [view, setView] = useState('list')
  const [modal, setModal] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const w = can(role, 'write')
  const today = localDateStr()

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    let l = tasks.data
    if (scope === 'mine') l = l.filter((x) => x.assigneeId === user.uid)
    if (status === 'open') l = l.filter((x) => x.status !== 'done')
    else if (status === 'overdue') l = l.filter((x) => x.status !== 'done' && x.dueDate && x.dueDate < today)
    else if (status) l = l.filter((x) => x.status === status)
    if (eventId) l = l.filter((x) => (eventId === '_none' ? !x.eventId : x.eventId === eventId))
    if (t) l = l.filter((x) => [x.title, x.eventName, x.assigneeName, x.notes].some((v) => v?.toLowerCase().includes(t)))
    const pr = { high: 0, medium: 1, low: 2 }
    return [...l].sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || (pr[a.priority] ?? 1) - (pr[b.priority] ?? 1))
  }, [tasks.data, q, scope, status, eventId, user.uid, today])

  if (tasks.loading) return <PageLoader />

  const toggle = async (t) => {
    try { await updateRecord(ctx, 'tasks', t.id, { status: t.status === 'done' ? 'todo' : 'done' }, { label: t.title }) } catch (e) { toast.error(e) }
  }
  const move = async (t, st) => {
    if (t.status === st) return
    try { await updateRecord(ctx, 'tasks', t.id, { status: st }, { label: t.title }) } catch (e) { toast.error(e) }
  }
  const counts = {
    open: tasks.data.filter((x) => x.status !== 'done').length,
    overdue: tasks.data.filter((x) => x.status !== 'done' && x.dueDate && x.dueDate < today).length,
  }

  const Row = ({ t }) => {
    const late = t.status !== 'done' && t.dueDate && t.dueDate < today
    return (
      <li className="flex items-center gap-3 px-4 py-3 hover:bg-white/55">
        <button type="button" disabled={!w} onClick={() => toggle(t)} aria-label="Toggle done"
          className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-1 transition', t.status === 'done' ? 'bg-emerald-500 text-white ring-emerald-500' : 'ring-slate-300 hover:ring-indigo-500')}>
          {t.status === 'done' && <Icon name="check" className="h-3 w-3" strokeWidth={3} />}
        </button>
        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setModal({ item: t })}>
          <p className={cx('truncate text-sm font-medium', t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>{t.title}</p>
          <p className="truncate text-xs text-slate-500">
            {t.eventId ? <Link to={`/events/${t.eventId}`} onClick={(e) => e.stopPropagation()} className="hover:text-indigo-600 hover:underline">{t.eventName || 'Event'}</Link> : 'General'}
            {' · '}{t.assigneeName || 'Unassigned'}
          </p>
        </button>
        <div className="hidden items-center gap-2 sm:flex">
          {t.status === 'in_progress' && <Badge color="blue">In progress</Badge>}
          <OptionBadge list={PRIORITIES} value={t.priority} />
        </div>
        <span className={cx('w-20 text-right text-xs', late ? 'font-semibold text-rose-600' : 'text-slate-500')}>{t.dueDate ? fmtDate(t.dueDate, { month: 'short', day: 'numeric' }) : '—'}</span>
      </li>
    )
  }

  return (
    <div>
      <PageHeader title="Tasks" subtitle={`${counts.open} open · ${counts.overdue} overdue`}
        actions={w && <Button icon="plus" onClick={() => setModal({})}>New task</Button>} />

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search tasks…" className="xl:w-72" />
        <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
          <Segmented value={scope} onChange={setScope} options={[{ value: 'all', label: 'Everyone' }, { value: 'mine', label: 'My tasks' }]} />
          {view === 'list' && <Select value={status} onChange={(e) => setStatus(e.target.value)} className="!w-auto min-w-36 flex-1 md:flex-none"
            options={[{ value: 'open', label: 'Open' }, { value: 'overdue', label: 'Overdue' }, ...TASK_STATUS]} placeholder="All tasks" />}
          <Select value={eventId} onChange={(e) => setEventId(e.target.value)} className="!w-auto min-w-40 flex-1 md:flex-none md:!w-52" placeholder="All events"
            options={[{ value: '_none', label: 'General (no event)' }, ...events.data.map((e) => ({ value: e.id, label: e.name }))]} />
          <Segmented value={view} onChange={setView} options={[{ value: 'list', icon: 'list', title: 'List' }, { value: 'board', icon: 'grid', title: 'Board' }]} />
        </div>
      </div>

      {view === 'list' ? (
        <Card className="overflow-hidden">
          {list.length === 0 ? (
            <EmptyState icon="checkCircle" title={tasks.data.length ? 'No tasks match' : 'No tasks yet'} description={tasks.data.length ? 'Try a different filter.' : 'Create tasks to keep your team on track.'}
              action={!tasks.data.length && w && <Button icon="plus" onClick={() => setModal({})}>New task</Button>} />
          ) : <ul className="divide-y divide-slate-900/[0.06]">{list.map((t) => <Row key={t.id} t={t} />)}</ul>}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {TASK_STATUS.map((col) => {
            const items = tasks.data
              .filter((x) => (x.status || 'todo') === col.value)
              .filter((x) => (scope !== 'mine' || x.assigneeId === user.uid) && (!eventId || (eventId === '_none' ? !x.eventId : x.eventId === eventId)))
              .filter((x) => !q.trim() || [x.title, x.eventName, x.assigneeName].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase())))
            return (
              <div key={col.value} className="rounded-2xl glass-soft p-3"
                onDragOver={(e) => w && e.preventDefault()}
                onDrop={(e) => { const id = e.dataTransfer.getData('text/task'); const t = tasks.data.find((x) => x.id === id); if (t) move(t, col.value) }}>
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-700"><span className={cx('h-2 w-2 rounded-full', DOT[col.color])} />{col.label}</span>
                  <span className="text-xs text-slate-500">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((t) => (
                    <div key={t.id} draggable={w} onDragStart={(e) => e.dataTransfer.setData('text/task', t.id)} onClick={() => setModal({ item: t })}
                      className="cursor-pointer rounded-xl border border-white/90 bg-white/80 p-3.5 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lg hover:shadow-indigo-900/10">
                      <p className="text-sm font-medium text-slate-800">{t.title}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{t.eventName || 'General'}</p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <OptionBadge list={PRIORITIES} value={t.priority} />
                        <span className={cx('text-xs', t.status !== 'done' && t.dueDate && t.dueDate < today ? 'font-semibold text-rose-600' : 'text-slate-500')}>{t.dueDate ? fmtDate(t.dueDate, { month: 'short', day: 'numeric' }) : ''}</span>
                      </div>
                      {t.assigneeName && <p className="mt-2 border-t border-slate-900/[0.06] pt-2 text-xs text-slate-500">{t.assigneeName}</p>}
                    </div>
                  ))}
                  {!items.length && <p className="rounded-xl border-2 border-dashed border-white/80 py-6 text-center text-xs text-slate-400">Drop tasks here</p>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <FormModal open={!!modal} onClose={() => setModal(null)} readOnly={!w}
        title={modal?.item ? (w ? 'Edit task' : 'Task') : 'New task'}
        fields={taskFields(events.data, members.data)} initial={modal?.item}
        onSubmit={async (v) => {
          const data = withTaskNames(v, events.data, members.data)
          if (modal.item) await updateRecord(ctx, 'tasks', modal.item.id, data)
          else await createRecord(ctx, 'tasks', data)
          toast.success(modal.item ? 'Task saved' : 'Task created')
        }}
        onDelete={modal?.item && can(role, 'delete') ? () => setConfirm(modal.item) : undefined} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title="Delete task?" message={`“${confirm?.title}” will be permanently removed.`}
        onConfirm={async () => { await deleteRecord(ctx, 'tasks', confirm.id, confirm.title); setModal(null); toast.success('Task deleted') }} />
    </div>
  )
}
