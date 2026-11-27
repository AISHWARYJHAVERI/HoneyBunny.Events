import CrudPage from '../components/CrudPage'
import { TEMPLATES } from '../lib/whatsapp'
import { Avatar, OptionBadge } from '../components/ui'
import { CONTACT_TYPES } from '../lib/schema'

const fields = [
  { name: 'name', label: 'Full name', required: true },
  { name: 'company', label: 'Company' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'type', label: 'Type', type: 'select', options: CONTACT_TYPES, default: 'client', required: true },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2, rows: 4 },
]

const columns = [
  { key: 'name', label: 'Name', render: (r) => <div className="flex items-center gap-3"><Avatar name={r.name} size="sm" /><div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500 md:hidden">{r.email}</p></div></div> },
  { key: 'company', label: 'Company' },
  { key: 'email', label: 'Email', hideOnMobile: true, className: 'hidden xl:table-cell', render: (r) => (r.email ? <a href={`mailto:${r.email}`} onClick={(e) => e.stopPropagation()} className="text-indigo-600 hover:underline">{r.email}</a> : '—') },
  { key: 'phone', label: 'Phone', hideOnMobile: true, render: (r) => (r.phone ? <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} onClick={(e) => e.stopPropagation()} className="hover:underline">{r.phone}</a> : '—') },
  { key: 'type', label: 'Type', render: (r) => <OptionBadge list={CONTACT_TYPES} value={r.type} /> },
]

export default function Contacts() {
  return (
    <CrudPage whatsapp={{ templates: TEMPLATES.contact }} collection="contacts" title="Contacts" singular="Contact" icon="users" fields={fields} columns={columns}
      searchKeys={['name', 'company', 'email', 'phone', 'notes']}
      filter={{ key: 'type', options: CONTACT_TYPES, placeholder: 'All types' }}
      emptyText="Add clients, partners and sponsors to keep every relationship in one place."
      csv={[{ label: 'Name', key: 'name' }, { label: 'Company', key: 'company' }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Type', key: 'type' }, { label: 'Notes', key: 'notes' }]} />
  )
}
