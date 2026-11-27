import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { createRecord, deleteRecord, updateRecord, useCollection } from '../lib/db'
import { can, LABEL_FIELD } from '../lib/schema'
import { downloadCSV } from '../lib/format'
import { Button, Card, ConfirmDialog, EmptyState, PageHeader, PageLoader, SearchInput, Select, useToast } from './ui'
import DataTable from './DataTable'
import { FormModal } from './EntityForm'
import { WhatsAppButton, WhatsAppModal } from './WhatsApp'

/** Generic list + create/edit/delete page for simple collections (contacts, vendors). */
export default function CrudPage({ collection, title, singular, icon, fields, columns, searchKeys, filter, csv, emptyText, whatsapp }) {
  const { orgId, role, ctx } = useAuth()
  const toast = useToast()
  const { data, loading } = useCollection(orgId, collection, { order: LABEL_FIELD[collection], dir: 'asc' })
  const [q, setQ] = useState('')
  const [f, setF] = useState('')
  const [modal, setModal] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [wa, setWa] = useState(null) // recipients for the WhatsApp dialog
  const w = can(role, 'write')
  const labelKey = LABEL_FIELD[collection]

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return data.filter((r) => (!f || r[filter.key] === f) && (!t || searchKeys.some((k) => String(r[k] || '').toLowerCase().includes(t))))
  }, [data, q, f, filter, searchKeys])

  if (loading) return <PageLoader />

  const toRecipient = (r) => ({ id: r.id, name: r.contactName || r[labelKey], phone: r.phone })
  const cols = whatsapp ? [...columns, {
    key: '_wa', label: '', sortable: false, className: 'w-12 text-right',
    render: (r) => <WhatsAppButton compact disabled={!r.phone} onClick={() => setWa([toRecipient(r)])} />,
  }] : columns

  return (
    <div>
      <PageHeader title={title} subtitle={`${data.length} ${data.length === 1 ? singular.toLowerCase() : title.toLowerCase()}`}
        actions={(
          <>
            {whatsapp && <WhatsAppButton label="Message all" disabled={!rows.some((r) => r.phone)} onClick={() => setWa(rows.filter((r) => r.phone).map(toRecipient))} />}
            <Button variant="secondary" icon="download" onClick={() => downloadCSV(`${collection}.csv`, rows, csv)} disabled={!rows.length}>Export</Button>
            {w && <Button icon="plus" onClick={() => setModal({})}>Add {singular.toLowerCase()}</Button>}
          </>
        )} />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-900/[0.06] p-4 sm:flex-row sm:items-center">
          <SearchInput value={q} onChange={setQ} placeholder={`Search ${title.toLowerCase()}…`} className="sm:w-80" />
          {filter && <Select value={f} onChange={(e) => setF(e.target.value)} options={filter.options} placeholder={filter.placeholder} className="sm:!w-48" />}
        </div>
        <DataTable columns={cols} rows={rows} onRowClick={(r) => setModal({ item: r })} initialSort={{ key: labelKey, dir: 'asc' }}
          empty={<EmptyState icon={icon} title={data.length ? `No ${title.toLowerCase()} match` : `No ${title.toLowerCase()} yet`} description={data.length ? 'Try a different search or filter.' : emptyText}
            action={!data.length && w && <Button icon="plus" onClick={() => setModal({})}>Add {singular.toLowerCase()}</Button>} />} />
      </Card>

      <FormModal open={!!modal} onClose={() => setModal(null)} readOnly={!w}
        title={modal?.item ? (w ? `Edit ${singular.toLowerCase()}` : singular) : `New ${singular.toLowerCase()}`}
        fields={fields} initial={modal?.item}
        onSubmit={async (v) => {
          if (modal.item) await updateRecord(ctx, collection, modal.item.id, v)
          else await createRecord(ctx, collection, v)
          toast.success(modal.item ? `${singular} saved` : `${singular} added`)
        }}
        onDelete={modal?.item && can(role, 'delete') ? () => setConfirm(modal.item) : undefined}
        extra={whatsapp && modal?.item?.phone ? <WhatsAppButton onClick={() => setWa([toRecipient(modal.item)])} /> : null} />
      {whatsapp && (
        <WhatsAppModal open={!!wa} onClose={() => setWa(null)} recipients={wa || []} templates={whatsapp.templates} entity={collection}
          title={wa?.length === 1 ? `WhatsApp ${wa[0].name}` : `WhatsApp ${wa?.length || 0} ${title.toLowerCase()}`} />
      )}
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title={`Delete ${singular.toLowerCase()}?`}
        message={`“${confirm?.[labelKey]}” will be permanently removed.`}
        onConfirm={async () => { await deleteRecord(ctx, collection, confirm.id, confirm[labelKey]); setModal(null); toast.success(`${singular} deleted`) }} />
    </div>
  )
}
