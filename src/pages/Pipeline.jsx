import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createRecord, deleteRecord, updateRecord, useCollection } from '../lib/db'
import { can, EVENT_TYPES, LEAD_SOURCES, LEAD_STAGES } from '../lib/schema'
import { downloadCSV, fmtDate, fmtMoney } from '../lib/format'
import { Button, ConfirmDialog, DOT, PageHeader, PageLoader, SearchInput, cx, useToast } from '../components/ui'
import { FormModal } from '../components/EntityForm'
import Icon from '../components/Icon'
import { WhatsAppButton, WhatsAppModal } from '../components/WhatsApp'
import { TEMPLATES } from '../lib/whatsapp'

const fields = [
  { name: 'title', label: 'Opportunity', required: true, span: 2, placeholder: 'Smith & Co. holiday party' },
  { name: 'contactName', label: 'Contact name' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'source', label: 'Source', type: 'select', options: LEAD_SOURCES },
  { name: 'eventType', label: 'Event type', type: 'select', options: EVENT_TYPES },
  { name: 'eventDate', label: 'Event date', type: 'date' },
  { name: 'guests', label: 'Expected guests', type: 'number', min: 0 },
  { name: 'value', label: 'Deal value', type: 'number', min: 0, step: 'any' },
  { name: 'stage', label: 'Stage', type: 'select', options: LEAD_STAGES, default: 'new', required: true, span: 2 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2, rows: 4 },
]

export default function Pipeline() {
  const { orgId, role, ctx, currency } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const leads = useCollection(orgId, 'leads')
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [over, setOver] = useState(null)
  const [converting, setConverting] = useState(false)
  const [waLead, setWaLead] = useState(null)
  // Suggest the template that matches the lead's stage.
  const leadTemplates = (l) => {
    const pick = l?.stage === 'won' ? 'won' : l?.stage === 'proposal' || l?.stage === 'negotiation' ? 'proposal' : 'followup'
    return [...TEMPLATES.lead].sort((a, b) => (a.id === pick ? -1 : b.id === pick ? 1 : 0))
  }
  const w = can(role, 'write')

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? leads.data.filter((l) => [l.title, l.contactName, l.email, l.eventType, l.source].some((v) => v?.toLowerCase().includes(t))) : leads.data
  }, [leads.data, q])

  if (leads.loading) return <PageLoader />

  const open = leads.data.filter((l) => !['won', 'lost'].includes(l.stage))
  const openValue = open.reduce((a, l) => a + (Number(l.value) || 0), 0)

  const move = async (lead, stage) => {
    if (!w || lead.stage === stage) return
    try { await updateRecord(ctx, 'leads', lead.id, { stage }, { label: `${lead.title} → ${LEAD_STAGES.find((s) => s.value === stage)?.label}` }) } catch (e) { toast.error(e) }
  }

  const convert = async (lead) => {
    setConverting(true)
    try {
      let clientId = ''
      if (lead.contactName) clientId = await createRecord(ctx, 'contacts', { name: lead.contactName, email: lead.email || '', phone: lead.phone || '', type: 'client', notes: `Converted from lead: ${lead.title}` })
      const id = await createRecord(ctx, 'events', {
        name: lead.title, type: lead.eventType || '', status: 'confirmed', startDate: lead.eventDate ? `${lead.eventDate}T10:00` : '', endDate: '',
        venue: '', address: '', capacity: lead.guests || 0, budget: 0, clientId, clientName: lead.contactName || '', description: lead.notes || '',
      })
      if (lead.stage !== 'won') await updateRecord(ctx, 'leads', lead.id, { stage: 'won' }, { log: false })
      toast.success('Converted to event')
      nav(`/events/${id}`)
    } catch (e) { toast.error(e) } finally { setConverting(false) }
  }

  return (
    <div>
      <PageHeader title="Sales pipeline" subtitle={`${open.length} open opportunities · ${fmtMoney(openValue, currency)} in play`}
        actions={(
          <>
            <Button variant="secondary" icon="download" disabled={!leads.data.length} onClick={() => downloadCSV('leads.csv', leads.data, [
              { label: 'Opportunity', key: 'title' }, { label: 'Contact', key: 'contactName' }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' },
              { label: 'Stage', key: 'stage' }, { label: 'Source', key: 'source' }, { label: 'Event type', key: 'eventType' }, { label: 'Event date', key: 'eventDate' },
              { label: 'Guests', key: 'guests' }, { label: 'Value', key: 'value' }, { label: 'Notes', key: 'notes' },
            ])}>Export</Button>
            {w && <Button icon="plus" onClick={() => setModal({})}>New lead</Button>}
          </>
        )} />
      <SearchInput value={q} onChange={setQ} placeholder="Search leads…" className="mb-5 sm:w-80" />

      <div className="scroll-thin -mx-4 snap-x snap-mandatory overflow-x-auto scroll-px-4 px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex min-w-max snap-x snap-mandatory gap-3 sm:gap-4">
          {LEAD_STAGES.map((st) => {
            const items = filtered.filter((l) => (l.stage || 'new') === st.value)
            const total = items.reduce((a, l) => a + (Number(l.value) || 0), 0)
            return (
              <div key={st.value}
                className={cx('flex w-[84vw] shrink-0 snap-start flex-col rounded-2xl p-3 transition sm:w-72', over === st.value ? 'bg-indigo-500/10 ring-2 ring-indigo-400/60 backdrop-blur' : 'glass-soft')}
                onDragOver={(e) => { if (w) { e.preventDefault(); setOver(st.value) } }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => { setOver(null); const l = leads.data.find((x) => x.id === e.dataTransfer.getData('text/lead')); if (l) move(l, st.value) }}>
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-700"><span className={cx('h-2 w-2 rounded-full', DOT[st.color])} />{st.label}<span className="font-normal text-slate-400">{items.length}</span></span>
                  <span className="text-xs font-medium text-slate-500">{fmtMoney(total, currency)}</span>
                </div>
                <div className="min-h-24 space-y-2">
                  {items.map((l) => (
                    <div key={l.id} draggable={w} onDragStart={(e) => e.dataTransfer.setData('text/lead', l.id)} onClick={() => setModal({ item: l })}
                      className="group relative cursor-pointer rounded-xl border border-white/90 bg-white/80 p-3.5 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lg hover:shadow-indigo-900/10">
                      <p className="text-sm font-semibold text-slate-800">{l.title}</p>
                      {l.contactName && <p className="mt-0.5 truncate pr-9 text-xs text-slate-500">{l.contactName}</p>}
                      {l.phone && <WhatsAppButton compact className="absolute right-2.5 top-2.5 !h-7 !w-7" onClick={() => setWaLead(l)} />}
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900">{fmtMoney(l.value, currency)}</span>
                        <span className="flex items-center gap-1 text-slate-500">{l.eventDate && <><Icon name="calendar" className="h-3.5 w-3.5" />{fmtDate(l.eventDate, { month: 'short', day: 'numeric' })}</>}</span>
                      </div>
                      {(l.eventType || l.guests > 0) && <p className="mt-1.5 text-[11px] text-slate-400">{[l.eventType, l.guests ? `${l.guests} guests` : ''].filter(Boolean).join(' · ')}</p>}
                      {w && (
                        <div className="mt-2.5 flex gap-1 border-t border-slate-900/[0.06] pt-2 lg:hidden lg:group-hover:flex">
                          <select value={l.stage || 'new'} onClick={(e) => e.stopPropagation()} onChange={(e) => move(l, e.target.value)}
                            className="select-chevron h-7 flex-1 rounded-lg border border-slate-900/10 bg-white/70 pl-2 pr-7 text-[11px] font-semibold text-slate-600" aria-label="Move to stage">
                            {LEAD_STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                          </select>
                        </div>
                      )}
                    </div>
                  ))}
                  {!items.length && <p className="rounded-xl border-2 border-dashed border-white/80 py-6 text-center text-xs text-slate-400">{w ? 'Drag leads here' : 'Empty'}</p>}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <FormModal open={!!modal} onClose={() => setModal(null)} readOnly={!w}
        title={modal?.item ? (w ? 'Edit lead' : 'Lead') : 'New lead'} fields={fields} initial={modal?.item}
        onSubmit={async (v) => {
          if (modal.item) await updateRecord(ctx, 'leads', modal.item.id, v)
          else await createRecord(ctx, 'leads', v)
          toast.success(modal.item ? 'Lead saved' : 'Lead created')
        }}
        onDelete={modal?.item && can(role, 'delete') ? () => setConfirm(modal.item) : undefined}
        extra={modal?.item && (
          <>
            {modal.item.phone && <WhatsAppButton onClick={() => setWaLead(modal.item)} />}
            {w && <Button variant="soft" icon="arrowRight" loading={converting} onClick={() => convert(modal.item)}>Convert to event</Button>}
          </>
        )} />
      <WhatsAppModal open={!!waLead} onClose={() => setWaLead(null)} entity="leads" title={waLead ? `WhatsApp ${waLead.contactName || waLead.title}` : ''}
        recipients={waLead ? [{ id: waLead.id, name: waLead.contactName || waLead.title, phone: waLead.phone }] : []}
        templates={leadTemplates(waLead)} vars={waLead ? { title: waLead.title, eventDate: waLead.eventDate ? ` on ${fmtDate(waLead.eventDate, { month: 'long', day: 'numeric', year: 'numeric' })}` : '' } : {}} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title="Delete lead?" message={`“${confirm?.title}” will be permanently removed.`}
        onConfirm={async () => { await deleteRecord(ctx, 'leads', confirm.id, confirm.title); setModal(null); toast.success('Lead deleted') }} />
    </div>
  )
}
