import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { createRecord, deleteRecord, sortBy, updateRecord } from '../lib/db'
import { can, LABEL_FIELD } from '../lib/schema'
import { downloadCSV } from '../lib/format'
import { Button, Card, ConfirmDialog, DOT, EmptyState, OptionBadge, SearchInput, Select, cx, useToast } from './ui'
import DataTable from './DataTable'
import { FormModal } from './EntityForm'
import { WhatsAppButton, WhatsAppModal } from './WhatsApp'
import Icon from './Icon'

/** Inline status dropdown (writers) or badge (viewers). */
export function StatusCell({ row, field, options, editable, onChange }) {
  if (!editable) return <OptionBadge list={options} value={row[field]} />
  const opt = options.find((o) => o.value === row[field])
  return (
    <span className="relative inline-flex items-center" onClick={(e) => e.stopPropagation()}>
      <span className={cx('pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full', DOT[opt?.color || 'slate'])} />
      <select value={row[field] || options[0].value} onChange={(e) => onChange(e.target.value)} aria-label="Status"
        className="select-chevron h-8 rounded-lg border border-white/80 bg-white/70 pl-6 pr-8 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none focus:ring-4 focus:ring-indigo-500/15">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </span>
  )
}

/**
 * Config-driven module that lives inside an event (crew, transport, schedule, …).
 * data: { event, guests, vendors, members, rows } — rows are this module's records for the event.
 * prefill: { values } opens the "new" form pre-filled (e.g. a pick-up for selected guests).
 */
export default function EventSection({ config: c, data, prefill, onPrefillDone }) {
  const { role, ctx, currency } = useAuth()
  const toast = useToast()
  const w = can(role, 'write')
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [status, setStatus] = useState('')
  const [modal, setModal] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [wa, setWa] = useState(null)
  const env = { ...data, currency, w }

  useEffect(() => { if (prefill) { setModal({ values: prefill.values }); onPrefillDone?.() } }, [prefill]) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    let l = data.rows
    if (group) l = l.filter((r) => r[c.groupField] === group)
    if (status) l = l.filter((r) => (r[c.statusField] || c.statusOptions[0].value) === status)
    if (t) l = l.filter((r) => c.searchKeys.some((k) => String(r[k] || '').toLowerCase().includes(t)))
    return c.sort ? sortBy(l, c.sort.key, c.sort.dir) : l
  }, [data.rows, q, group, status, c])

  const quick = async (row, patch) => {
    try { await updateRecord(ctx, c.name, row.id, patch, { label: `${row[LABEL_FIELD[c.name]] || c.singular} → ${Object.values(patch)[0]}` }) } catch (e) { toast.error(e) }
  }

  const columns = useMemo(() => {
    const cols = [...c.columns(env)]
    if (c.statusField) cols.push({ key: c.statusField, label: 'Status', render: (r) => <StatusCell row={r} field={c.statusField} options={c.statusOptions} editable={w} onChange={(v) => quick(r, { [c.statusField]: v })} /> })
    if (c.actions) {
      cols.push({
        key: '_actions', label: '', sortable: false, className: 'text-right',
        render: (r) => (
          <span className="inline-flex gap-1.5" onClick={(e) => e.stopPropagation()}>
            {c.actions.filter((a) => !a.show || a.show(r, env)).map((a) => (
              <WhatsAppButton key={a.key} compact={!a.text} label={a.text} className={a.text ? '!h-8 !rounded-lg !px-2.5 !text-xs' : ''} onClick={() => setWa(a.open(r, env))} />
            ))}
          </span>
        ),
      })
    }
    return cols
  }, [c, env, w]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (values) => {
    const v = c.prepare ? c.prepare(values, env) : values
    const payload = { ...v, eventId: data.event.id }
    if (modal.item) await updateRecord(ctx, c.name, modal.item.id, payload)
    else await createRecord(ctx, c.name, payload)
    toast.success(modal.item ? `${c.singular} saved` : `${c.singular} added`)
  }

  const summary = c.summary ? c.summary(data.rows, env) : []
  const groupCounts = c.groupOptions ? Object.fromEntries(c.groupOptions.map((g) => [g.value, data.rows.filter((r) => r[c.groupField] === g.value).length])) : {}
  const bulk = c.bulk && c.bulk(rows, env)

  return (
    <div className="space-y-5">
      {summary.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {summary.map((s) => (
            <Card key={s.label} className="p-4">
              <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500">{s.label}</p>
              <p className={cx('mt-1 truncate text-xl font-extrabold tracking-tight', s.tone || 'text-slate-900')}>{s.value}</p>
              {s.hint && <p className="truncate text-xs text-slate-500">{s.hint}</p>}
            </Card>
          ))}
        </div>
      )}

      {c.groupOptions && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" onClick={() => setGroup('')} className={cx('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition', !group ? 'bg-slate-900 text-white shadow-md' : 'glass text-slate-600 hover:bg-white/80')}>
            All <span className="opacity-60">{data.rows.length}</span>
          </button>
          {c.groupOptions.filter((g) => groupCounts[g.value] || c.showEmptyGroups).map((g) => (
            <button key={g.value} type="button" onClick={() => setGroup(group === g.value ? '' : g.value)}
              className={cx('flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition', group === g.value ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-glow' : 'glass text-slate-600 hover:bg-white/80')}>
              <span className={cx('h-1.5 w-1.5 rounded-full', group === g.value ? 'bg-white' : DOT[g.color || 'slate'])} />{g.label} <span className="opacity-60">{groupCounts[g.value] || 0}</span>
            </button>
          ))}
        </div>
      )}

      {c.help && (
        <div className="flex items-start gap-3 rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.06] px-4 py-3 text-sm text-slate-700 backdrop-blur">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white"><Icon name="bolt" className="h-3.5 w-3.5" /></span>
          <div className="min-w-0 flex-1">{c.help(env)}</div>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-900/[0.06] p-4 xl:flex-row xl:items-center">
          <SearchInput value={q} onChange={setQ} placeholder={`Search ${c.title.toLowerCase()}…`} className="xl:w-72" />
          {c.statusField && <Select value={status} onChange={(e) => setStatus(e.target.value)} options={c.statusOptions} placeholder="All statuses" className="!w-auto min-w-40" />}
          <div className="flex flex-wrap gap-2 xl:ml-auto">
            {bulk && <WhatsAppButton label={bulk.label} className="!h-8 !rounded-lg !px-3 !text-xs" disabled={!bulk.recipients.length} onClick={() => setWa(bulk)} />}
            {c.csv && <Button variant="secondary" size="sm" icon="download" disabled={!rows.length} onClick={() => downloadCSV(`${data.event.name}-${c.name}.csv`, rows, c.csv(env))}>Export</Button>}
            {w && <Button size="sm" icon="plus" onClick={() => setModal({})}>Add {c.singular.toLowerCase()}</Button>}
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={c.icon} title={data.rows.length ? `No ${c.title.toLowerCase()} match` : `No ${c.title.toLowerCase()} yet`} description={data.rows.length ? 'Try a different filter.' : c.empty}
            action={!data.rows.length && w && <Button icon="plus" onClick={() => setModal({})}>Add {c.singular.toLowerCase()}</Button>} />
        ) : c.renderList ? c.renderList(rows, { open: (r) => setModal({ item: r }), env, quick })
          : <DataTable columns={columns} rows={rows} onRowClick={(r) => setModal({ item: r })} />}
      </Card>

      <FormModal open={!!modal} onClose={() => setModal(null)} readOnly={!w} size="lg"
        title={modal?.item ? (w ? `Edit ${c.singular.toLowerCase()}` : c.singular) : `New ${c.singular.toLowerCase()}`}
        fields={c.fields(env)} initial={modal?.item || { ...(c.defaults ? c.defaults(env) : {}), ...(modal?.values || {}) }}
        onSubmit={save}
        onDelete={modal?.item && can(role, 'delete') ? () => setConfirm(modal.item) : undefined}
        extra={modal?.item && c.actions ? c.actions.filter((a) => !a.show || a.show(modal.item, env)).map((a) => (
          <WhatsAppButton key={a.key} label={a.text || 'WhatsApp'} onClick={() => setWa(a.open(modal.item, env))} />
        )) : null} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title={`Delete ${c.singular.toLowerCase()}?`}
        message={`“${confirm?.[LABEL_FIELD[c.name]] || c.singular}” will be permanently removed.`}
        onConfirm={async () => { await deleteRecord(ctx, c.name, confirm.id, confirm[LABEL_FIELD[c.name]]); setModal(null); toast.success(`${c.singular} deleted`) }} />
      <WhatsAppModal open={!!wa} onClose={() => setWa(null)} recipients={wa?.recipients || []} templates={wa?.templates} vars={wa?.vars} title={wa?.title} entity={wa?.entity || c.name} />
    </div>
  )
}
