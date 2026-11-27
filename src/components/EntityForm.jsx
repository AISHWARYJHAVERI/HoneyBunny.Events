import { useState } from 'react'
import { Button, Field, Input, Modal, Select, Textarea, cx, useToast } from './ui'

function initialValues(fields, initial) {
  const v = {}
  fields.forEach((f) => {
    const cur = initial?.[f.name]
    v[f.name] = cur ?? f.default ?? (f.type === 'checkbox' ? false : '')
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
      const v = values[f.name]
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
        const common = { value: values[f.name] ?? '', disabled: readOnly || f.disabled, onChange: (e) => set(f.name, e.target.value), placeholder: f.placeholder }
        let control
        if (f.type === 'textarea') control = <Textarea rows={f.rows || 3} maxLength={5000} {...common} />
        else if (f.type === 'select') control = <Select options={f.options} placeholder={f.placeholder ?? (f.required ? undefined : '—')} {...common} />
        else if (f.type === 'checkbox') {
          control = (
            <span className="flex items-center gap-2 pt-1">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600" checked={!!values[f.name]} disabled={readOnly} onChange={(e) => set(f.name, e.target.checked)} />
              <span className="text-sm text-slate-600">{f.checkLabel || 'Yes'}</span>
            </span>
          )
        } else control = <Input type={f.type || 'text'} min={f.min} max={f.max} step={f.step} maxLength={f.type === 'number' ? undefined : 500} {...common} />
        return (
          <Field key={f.name} label={f.label} required={f.required} error={errors[f.name]} hint={f.hint} className={cx(f.span === 2 && 'sm:col-span-2')}>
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
