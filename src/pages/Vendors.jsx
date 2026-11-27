import CrudPage from '../components/CrudPage'
import { TEMPLATES } from '../lib/whatsapp'
import { Badge } from '../components/ui'
import Icon from '../components/Icon'
import { VENDOR_CATEGORIES } from '../lib/schema'
import { safeUrl } from '../lib/format'

const fields = [
  { name: 'name', label: 'Vendor name', required: true },
  { name: 'category', label: 'Category', type: 'select', options: VENDOR_CATEGORIES },
  { name: 'contactName', label: 'Contact person' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'website', label: 'Website', placeholder: 'example.com' },
  { name: 'rating', label: 'Rating (0–5)', type: 'number', min: 0, max: 5, step: 1 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2, rows: 4, placeholder: 'Pricing, terms, past performance…' },
]

function Stars({ value }) {
  const n = Math.round(Number(value) || 0)
  return <span className="inline-flex">{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" className={`h-4 w-4 ${i <= n ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />)}</span>
}

const columns = [
  { key: 'name', label: 'Vendor', render: (r) => <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.contactName || '—'}</p></div> },
  { key: 'category', label: 'Category', render: (r) => (r.category ? <Badge color="indigo">{r.category}</Badge> : '—') },
  { key: 'email', label: 'Contact', hideOnMobile: true, render: (r) => <div className="text-xs"><p>{r.email || '—'}</p><p className="text-slate-500">{r.phone}</p></div> },
  {
    key: 'website', label: 'Website', hideOnMobile: true, className: 'hidden xl:table-cell', render: (r) => {
      const u = safeUrl(r.website)
      return u ? <a href={u} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-indigo-600 hover:underline">{r.website.replace(/^https?:\/\//, '')}</a> : '—'
    },
  },
  { key: 'rating', label: 'Rating', render: (r) => <Stars value={r.rating} /> },
]

export default function Vendors() {
  return (
    <CrudPage whatsapp={{ templates: TEMPLATES.vendor }} collection="vendors" title="Vendors" singular="Vendor" icon="briefcase" fields={fields} columns={columns}
      searchKeys={['name', 'category', 'contactName', 'email', 'phone', 'notes']}
      filter={{ key: 'category', options: VENDOR_CATEGORIES, placeholder: 'All categories' }}
      emptyText="Keep your caterers, venues, photographers and suppliers organized and rated."
      csv={[{ label: 'Name', key: 'name' }, { label: 'Category', key: 'category' }, { label: 'Contact', key: 'contactName' }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Website', key: 'website' }, { label: 'Rating', key: 'rating' }, { label: 'Notes', key: 'notes' }]} />
  )
}
