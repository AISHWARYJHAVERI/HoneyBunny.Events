// Single source of truth for record shapes. Mirrored in firestore.rules — keep both in sync.

export const ROLES = [
  { value: 'admin', label: 'Admin', description: 'Full access, manages team and settings' },
  { value: 'manager', label: 'Manager', description: 'Create, edit and delete records' },
  { value: 'member', label: 'Member', description: 'Create and edit records' },
  { value: 'viewer', label: 'Viewer', description: 'Read-only access' },
]

export const PERMS = {
  write: ['admin', 'manager', 'member'],
  delete: ['admin', 'manager'],
  admin: ['admin'],
  audit: ['admin', 'manager'],
}
export const can = (role, perm) => !!role && PERMS[perm].includes(role)

export const EVENT_STATUS = [
  { value: 'planning', label: 'Planning', color: 'slate' },
  { value: 'confirmed', label: 'Confirmed', color: 'blue' },
  { value: 'in_progress', label: 'In progress', color: 'amber' },
  { value: 'completed', label: 'Completed', color: 'emerald' },
  { value: 'cancelled', label: 'Cancelled', color: 'rose' },
]
export const LEAD_STAGES = [
  { value: 'new', label: 'New', color: 'slate' },
  { value: 'contacted', label: 'Contacted', color: 'blue' },
  { value: 'proposal', label: 'Proposal sent', color: 'violet' },
  { value: 'negotiation', label: 'Negotiation', color: 'amber' },
  { value: 'won', label: 'Won', color: 'emerald' },
  { value: 'lost', label: 'Lost', color: 'rose' },
]
export const TASK_STATUS = [
  { value: 'todo', label: 'To do', color: 'slate' },
  { value: 'in_progress', label: 'In progress', color: 'blue' },
  { value: 'done', label: 'Done', color: 'emerald' },
]
export const PRIORITIES = [
  { value: 'low', label: 'Low', color: 'slate' },
  { value: 'medium', label: 'Medium', color: 'amber' },
  { value: 'high', label: 'High', color: 'rose' },
]
export const RSVP = [
  { value: 'pending', label: 'Pending', color: 'slate' },
  { value: 'yes', label: 'Attending', color: 'emerald' },
  { value: 'maybe', label: 'Maybe', color: 'amber' },
  { value: 'no', label: 'Declined', color: 'rose' },
]
export const CONTACT_TYPES = [
  { value: 'client', label: 'Client', color: 'indigo' },
  { value: 'lead', label: 'Lead', color: 'amber' },
  { value: 'partner', label: 'Partner', color: 'emerald' },
  { value: 'sponsor', label: 'Sponsor', color: 'violet' },
  { value: 'other', label: 'Other', color: 'slate' },
]

const opts = (arr) => arr.map((v) => ({ value: v, label: v }))
export const EVENT_TYPES = opts(['Conference', 'Wedding', 'Corporate', 'Concert', 'Party', 'Workshop', 'Festival', 'Exhibition', 'Fundraiser', 'Other'])
export const VENDOR_CATEGORIES = opts(['Venue', 'Catering', 'Photography', 'Music / DJ', 'Decor', 'AV / Tech', 'Transport', 'Security', 'Florist', 'Printing', 'Other'])
export const EXPENSE_CATEGORIES = opts(['Venue', 'Catering', 'Entertainment', 'Decor', 'Marketing', 'Staff', 'Equipment', 'Travel', 'Other'])
export const LEAD_SOURCES = opts(['Website', 'Referral', 'Social media', 'Email', 'Phone', 'Walk-in', 'Other'])
export const TICKET_TYPES = opts(['General', 'VIP', 'Speaker', 'Staff', 'Press', 'Sponsor'])
export const CURRENCIES = opts(['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'AED', 'SGD', 'JPY'])

export const FIELDS = {
  events: ['name', 'type', 'status', 'startDate', 'endDate', 'venue', 'address', 'capacity', 'budget', 'clientId', 'clientName', 'description'],
  contacts: ['name', 'email', 'phone', 'company', 'type', 'notes'],
  vendors: ['name', 'category', 'contactName', 'email', 'phone', 'website', 'rating', 'notes'],
  leads: ['title', 'contactName', 'email', 'phone', 'eventType', 'eventDate', 'guests', 'value', 'stage', 'source', 'notes'],
  tasks: ['title', 'eventId', 'eventName', 'assigneeId', 'assigneeName', 'dueDate', 'priority', 'status', 'notes'],
  guests: ['eventId', 'name', 'email', 'phone', 'rsvp', 'ticketType', 'checkedIn', 'notes'],
  expenses: ['eventId', 'item', 'category', 'vendorId', 'vendorName', 'amount', 'paid', 'dueDate', 'notes'],
}
export const NUMBER_FIELDS = new Set(['capacity', 'budget', 'rating', 'guests', 'value', 'amount'])
export const BOOL_FIELDS = new Set(['checkedIn', 'paid'])
export const LONG_FIELDS = new Set(['notes', 'description'])

export const LABEL_FIELD = { events: 'name', contacts: 'name', vendors: 'name', leads: 'title', tasks: 'title', guests: 'name', expenses: 'item' }

export const optionOf = (list, value) => list.find((o) => o.value === value)
