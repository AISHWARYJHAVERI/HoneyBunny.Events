import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { logActivity } from '../lib/db'
import { can } from '../lib/schema'
import { fillTemplate, toWhatsAppNumber, waLink } from '../lib/whatsapp'
import { Avatar, Badge, Button, Field, Modal, Select, Textarea, cx } from './ui'
import Icon from './Icon'

export function WhatsAppGlyph({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.15.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.88 2.4 1.01 2.57c.12.16 1.74 2.65 4.21 3.72.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z" />
    </svg>
  )
}

/** Small green icon button that opens the WhatsApp dialog. */
export function WhatsAppButton({ onClick, label = 'WhatsApp', compact = false, disabled, className }) {
  return (
    <button type="button" disabled={disabled} title={disabled ? 'No phone number' : `Message on ${label === 'WhatsApp' ? 'WhatsApp' : label}`}
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className={cx('inline-flex shrink-0 items-center justify-center gap-1.5 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40',
        'bg-gradient-to-br from-emerald-400 to-green-600 shadow-[0_8px_18px_-8px_rgb(22_163_74/0.7)] hover:brightness-110 disabled:shadow-none',
        compact ? 'h-8 w-8 rounded-lg' : 'h-10 rounded-xl px-4 text-sm', className)}>
      <WhatsAppGlyph className="h-4 w-4" />
      {!compact && label}
    </button>
  )
}

/**
 * recipients: [{ id, name, phone, vars? }]  — vars override per person.
 * templates: [{ id, label, text }]; vars: shared placeholder values.
 */
export function WhatsAppModal({ open, onClose, title = 'Send WhatsApp message', recipients = [], templates, vars = {}, entity = 'contacts' }) {
  const { org, name: sender, ctx, role } = useAuth()
  const cc = org?.countryCode || ''
  const [tpl, setTpl] = useState(templates?.[0]?.id)
  const [text, setText] = useState('')
  const [sent, setSent] = useState({})

  const tplKey = (templates || []).map((t) => t.id).join(',')
  useEffect(() => {
    if (!open) return
    const t = templates?.find((x) => x.id === tpl) || templates?.[0]
    setText(t?.text || '')
  }, [open, tpl, tplKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setSent({}); setTpl(templates?.[0]?.id) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => recipients.map((r) => ({ ...r, number: toWhatsAppNumber(r.phone, cc) })), [recipients, cc])
  const reachable = list.filter((r) => r.number)
  const single = recipients.length === 1
  const personalise = (r) => fillTemplate(text, { org: org?.name, sender, ...vars, ...r.vars, name: (r.name || '').split(' ')[0] || 'there' })

  const send = (r) => {
    window.open(waLink(r.number, personalise(r)), '_blank', 'noopener,noreferrer')
    setSent((s) => ({ ...s, [r.id]: true }))
    if (can(role, 'write') && ctx) logActivity(ctx, 'messaged', entity, r.id, `WhatsApp to ${r.name}`)
  }
  if (!open) return null
  const preview = list[0] ? personalise(list[0]) : ''
  const sentCount = Object.keys(sent).length

  return (
    <Modal open={open} onClose={onClose} title={title} size="lg"
      description={single ? undefined : `${reachable.length} of ${list.length} recipients have a usable phone number`}
      footer={single ? (
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          {reachable[0] && (
            <button type="button" onClick={() => send(reachable[0])}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgb(22_163_74/0.6)] transition hover:brightness-110">
              <WhatsAppGlyph /> {sent[reachable[0].id] ? 'Open again' : 'Open in WhatsApp'}
            </button>
          )}
        </>
      ) : <Button variant="secondary" onClick={onClose}>Done{sentCount ? ` · ${sentCount} sent` : ''}</Button>}>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          {templates?.length > 1 && (
            <Field label="Template"><Select value={tpl} onChange={(e) => setTpl(e.target.value)} options={templates.map((t) => ({ value: t.id, label: t.label }))} /></Field>
          )}
          <Field label="Message" hint="Placeholders like {name}, {event}, {date}, {venue} are filled in for each person. *bold* and _italic_ work in WhatsApp.">
            <Textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
          </Field>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-slate-700">Preview{list[0] ? ` for ${list[0].name}` : ''}</p>
          <div className="rounded-2xl bg-[#e7ddd3] bg-[radial-gradient(rgba(0,0,0,0.05)_1px,transparent_1px)] p-4 [background-size:14px_14px]">
            <div className="ml-auto max-w-[92%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 shadow-sm"
              dangerouslySetInnerHTML={{ __html: formatPreview(preview) }} />
          </div>
          {single && !reachable[0] && <NoNumber name={list[0]?.name} cc={cc} />}
        </div>
      </div>

      {!single && (
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-slate-700">Recipients</p>
            <p className="text-xs text-slate-500">{sentCount} of {reachable.length} opened</p>
          </div>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-900/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-600 transition-all" style={{ width: `${reachable.length ? (sentCount / reachable.length) * 100 : 0}%` }} /></div>
          <ul className="scroll-thin max-h-72 divide-y divide-slate-900/[0.06] overflow-y-auto rounded-2xl border border-white/80 bg-white/50">
            {list.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <Avatar name={r.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{r.name}</p>
                  <p className="truncate text-xs text-slate-500">{r.number ? `+${r.number}` : r.phone ? 'Invalid number — add country code' : 'No phone number'}</p>
                </div>
                {sent[r.id] ? <Badge color="emerald" dot>Opened</Badge> : null}
                <Button size="sm" variant={sent[r.id] ? 'ghost' : 'soft'} disabled={!r.number} onClick={() => send(r)}>
                  <WhatsAppGlyph className="h-3.5 w-3.5" />{sent[r.id] ? 'Again' : 'Send'}
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500"><Icon name="bolt" className="mt-0.5 h-3.5 w-3.5 shrink-0" />Each “Send” opens WhatsApp with the message ready — press send there, then come back for the next person.</p>
        </div>
      )}
    </Modal>
  )
}

function NoNumber({ name, cc }) {
  return (
    <p className="mt-3 rounded-xl bg-amber-100/70 px-3 py-2 text-xs text-amber-900">
      {name || 'This person'} has no usable phone number. Add one with the country code (e.g. +91 98765 43210){cc ? '' : ', or set a default country code in Settings → Organization'}.
    </p>
  )
}

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
/** Render WhatsApp's *bold* / _italic_ / ~strike~ safely (escaped first). */
function formatPreview(s) {
  return esc(s || ' ').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>').replace(/~([^~\n]+)~/g, '<s>$1</s>')
}
