import { useMemo, useState } from 'react'
import { Button, Field, Input, Modal, Select, Textarea, cx, useToast } from './ui'
import Icon from './Icon'

/** Searchable checkbox list, value is an array of option values. */
function MultiSelect({ options = [], value = [], onChange, disabled, max }) {
  const [q, setQ] = useState('')
  const sel = new Set(value)
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? options.filter((o) => `${o.label} ${o.hint || ''}`.toLowerCase().includes(t)) : options
  }, [options, q])
  const toggle = (v) => onChange(sel.has(v) ? value.filter((x) => x !== v) : [...value, v])
  const allShown = shown.length > 0 && shown.every((o) => sel.has(o.value))
  return (
    <div className="overflow-hidden rounded-xl border border-slate-900/10 bg-white/60">
      <div className="flex items-center gap-2 border-b border-slate-900/[0.06] px-3 py-2">
        <Icon name="search" className="h-4 w-4 shrink-0 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" disabled={disabled}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
        <span className={cx('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold', max && value.length > max ? 'bg-rose-500/15 text-rose-700' : 'bg-indigo-500/10 text-indigo-700')}>
          {value.length}{max ? ` / ${max}` : ''} selected
        </span>
        {!disabled && shown.length > 0 && (
          <button type="button" className="shrink-0 text-xs font-semibold text-indigo-600 hover:underline"
            onClick={() => onChange(allShown ? value.filter((v) => !shown.some((o) => o.value === v)) : [...new Set([...value, ...shown.map((o) => o.value)])])}>
            {allShown ? 'Clear' : 'Select all'}
          </button>
        )}
      </div>
      <ul className="scroll-thin max-h-52 overflow-y-auto py-1">
        {shown.length === 0 && <li className="px-3 py-3 text-center text-xs text-slate-400">No matches</li>}
        {shown.map((o) => (
          <li key={o.value}>
            <label className={cx('flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-sm hover:bg-indigo-500/5', disabled && 'cursor-default')}>
              <input type="checkbox" className="h-4 w-4 rounded" checked={sel.has(o.value)} disabled={disabled} onChange={() => toggle(o.value)} />
              <span className="min-w-0 flex-1 truncate text-slate-800">{o.label}</span>
              {o.hint && <span className="shrink-0 truncate text-xs text-slate-400">{o.hint}</span>}
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}

function initialValues(fields, initial) {
  const v = {}
  fields.forEach((f) => {
    if (f.type === 'section') return
    const cur = initial?.[f.name]
    const fallback = f.type === 'checkbox' ? false : f.type === 'multiselect' ? [] : f.type === 'select' && f.required ? (f.options?.[0]?.value ?? '') : ''
    v[f.name] = cur ?? f.default ?? fallback
    if (f.type === 'number' && (cur === 0 || cur === undefined) && f.default === undefined) v[f.name] = cur ?? ''
  })
  return v
}

/**
 * Generic form. fields: [{ name, label, type, options, required, span, placeholder, hint, min, max, step }]
 */
export function EntityForm({ id = 'entity-form', fields, initial, onSubmit, readOnly = false }) {
  const [values, setValues] = useState(() => initialValues(fields, initial))
  const [errors, setErrors] = useState({})
  const set = (name, val) => { setValues((v) => ({ ...v, [name]: val })); setErrors((e) => ({ ...e, [name]: undefined })) }

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    fields.forEach((f) => {
      if (f.type === 'section') return
      const v = values[f.name]
      if (f.type === 'multiselect' && f.max && v.length > f.max) errs[f.name] = `Only ${f.max} allowed`
      if (f.required && (v === '' || v == null)) errs[f.name] = 'Required'
      if (f.type === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) errs[f.name] = 'Invalid email'
      if (f.type === 'number' && v !== '' && (Number.isNaN(Number(v)) || Number(v) < 0)) errs[f.name] = 'Must be a positive number'
      if (f.type === 'number' && f.max !== undefined && Number(v) > f.max) errs[f.name] = `Max ${f.max}`
    })
    if (values.startDate && values.endDate && values.endDate < values.startDate) errs.endDate = 'End must be after start'
    setErrors(errs)
    if (Object.keys(errs).length) return
    await onSubmit(values)
  }

  return (
    <form id={id} onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      {fields.map((f) => {
        if (f.type === 'section') {
          return (
            <div key={f.name} className="-mb-1 mt-2 flex items-center gap-3 sm:col-span-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">{f.label}</span>
              <span className="h-px flex-1 bg-slate-900/[0.08]" />
            </div>
          )
        }
        const common = { value: values[f.name] ?? '', disabled: readOnly || f.disabled, onChange: (e) => set(f.name, e.target.value), placeholder: f.placeholder }
        let control
        if (f.type === 'textarea') control = <Textarea rows={f.rows || 3} maxLength={5000} {...common} />
        else if (f.type === 'select') control = <Select options={f.options} placeholder={f.placeholder ?? (f.required ? undefined : '—')} {...common} />
        else if (f.type === 'multiselect') control = <MultiSelect options={f.options} value={values[f.name] || []} max={f.max} disabled={readOnly} onChange={(v) => set(f.name, v)} />
        else if (f.type === 'checkbox') {
          control = (
            <span className="flex items-center gap-2 pt-1">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600" checked={!!values[f.name]} disabled={readOnly} onChange={(e) => set(f.name, e.target.checked)} />
              <span className="text-sm text-slate-600">{f.checkLabel || 'Yes'}</span>
            </span>
          )
        } else control = <Input type={f.type || 'text'} min={f.min} max={f.max} step={f.step} maxLength={f.type === 'number' ? undefined : 500} {...common} />
        return (
          <Field key={f.name} as={f.type === 'multiselect' ? 'div' : 'label'} label={typeof f.label === 'function' ? f.label(values) : f.label} required={f.required} error={errors[f.name]} hint={f.hint} className={cx(f.span === 2 && 'sm:col-span-2')}>
            {control}
          </Field>
        )
      })}
    </form>
  )
}

/** Modal wrapping EntityForm with Save / Delete actions. */
export function FormModal({ open, onClose, title, description, fields, initial, onSubmit, onDelete, readOnly, submitLabel = 'Save', size = 'md', extra }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  if (!open) return null
  const handle = async (values) => {
    setBusy(true)
    try { await onSubmit(values); onClose() } catch (e) { toast.error(e) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size={size}
      footer={(
        <>
          {onDelete && !readOnly && <Button variant="ghost" className="mr-auto text-rose-600 hover:bg-rose-50 hover:text-rose-700" icon="trash" onClick={onDelete}>Delete</Button>}
          {extra}
          <Button variant="secondary" onClick={onClose}>{readOnly ? 'Close' : 'Cancel'}</Button>
          {!readOnly && <Button type="submit" form="entity-form" loading={busy}>{submitLabel}</Button>}
        </>
      )}>
      <EntityForm key={initial?.id || 'new'} fields={fields} initial={initial} onSubmit={handle} readOnly={readOnly} />
    </Modal>
  )
}
