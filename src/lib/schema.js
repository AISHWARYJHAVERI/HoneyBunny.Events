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

/* ---------- Operations modules ---------- */
const o = (value, label, color) => ({ value, label, color })
export const GUEST_GROUPS = opts(['Family', 'Friends', 'VIP', 'Speaker', 'Sponsor', 'Media', 'Staff', 'Corporate', 'Other'])
export const ARRIVAL_MODES = [o('flight', 'Flight'), o('train', 'Train'), o('car', 'Car / self'), o('bus', 'Bus'), o('other', 'Other')]

export const TRIP_TYPES = [o('pickup', 'Pick-up', 'emerald'), o('drop', 'Drop', 'blue'), o('transfer', 'Transfer', 'violet'), o('tour', 'Tour', 'amber')]
export const TRIP_STATUS = [o('scheduled', 'Scheduled', 'slate'), o('dispatched', 'Driver assigned', 'blue'), o('en_route', 'On the way', 'amber'), o('completed', 'Completed', 'emerald'), o('cancelled', 'Cancelled', 'rose')]

export const DEPARTMENTS = [
  o('management', 'Management', 'indigo'), o('production', 'Production', 'violet'), o('hospitality', 'Hospitality', 'emerald'),
  o('logistics', 'Logistics', 'blue'), o('decor', 'Décor', 'rose'), o('marketing', 'Marketing', 'amber'),
  o('security', 'Security', 'slate'), o('catering', 'Catering', 'amber'), o('av', 'AV / Tech', 'blue'), o('other', 'Other', 'slate'),
]
export const CREW_STATUS = [o('invited', 'Invited', 'slate'), o('confirmed', 'Confirmed', 'blue'), o('on_site', 'On site', 'emerald'), o('off_duty', 'Off duty', 'rose')]

export const SCHEDULE_TYPES = [
  o('session', 'Session', 'indigo'), o('ceremony', 'Ceremony', 'violet'), o('meal', 'Meal', 'amber'), o('travel', 'Travel', 'blue'),
  o('tour', 'Tour / excursion', 'emerald'), o('setup', 'Setup', 'slate'), o('rehearsal', 'Rehearsal', 'rose'), o('break', 'Break', 'slate'), o('other', 'Other', 'slate'),
]

export const PRODUCTION_CATEGORIES = [
  o('decor', 'Décor', 'rose'), o('stage', 'Stage', 'violet'), o('lighting', 'Lighting', 'amber'), o('sound', 'Sound', 'blue'), o('florals', 'Florals', 'emerald'),
  o('signage', 'Signage', 'indigo'), o('furniture', 'Furniture', 'slate'), o('printing', 'Printing', 'slate'), o('other', 'Other', 'slate'),
]
export const PRODUCTION_STATUS = [o('planned', 'Planned', 'slate'), o('ordered', 'Ordered', 'blue'), o('delivered', 'Delivered', 'amber'), o('installed', 'Installed', 'emerald'), o('returned', 'Returned', 'violet')]

export const MARKETING_CHANNELS = [
  o('social', 'Social media', 'violet'), o('email', 'Email', 'blue'), o('whatsapp', 'WhatsApp', 'emerald'), o('print', 'Print', 'slate'), o('pr', 'PR / media', 'indigo'),
  o('influencer', 'Influencer', 'rose'), o('ads', 'Paid ads', 'amber'), o('website', 'Website', 'blue'), o('other', 'Other', 'slate'),
]
export const MARKETING_STATUS = [o('idea', 'Idea', 'slate'), o('planned', 'Planned', 'blue'), o('scheduled', 'Scheduled', 'violet'), o('live', 'Live', 'emerald'), o('done', 'Done', 'slate')]

export const GUEST_EXTRA = ['group', 'plusOnes', 'dietary', 'accessibility', 'message', 'hotel', 'roomNumber', 'checkIn', 'checkOut',
  'arrivalDate', 'arrivalTime', 'arrivalMode', 'travelNumber', 'departureDate', 'departureTime', 'pickupRequired', 'dropRequired', 'rsvpToken', 'rsvpRespondedAt']

export const FIELDS = {
  events: ['name', 'type', 'status', 'startDate', 'endDate', 'venue', 'address', 'capacity', 'budget', 'clientId', 'clientName', 'description'],
  contacts: ['name', 'email', 'phone', 'company', 'type', 'notes'],
  vendors: ['name', 'category', 'contactName', 'email', 'phone', 'website', 'rating', 'notes'],
  leads: ['title', 'contactName', 'email', 'phone', 'eventType', 'eventDate', 'guests', 'value', 'stage', 'source', 'notes'],
  tasks: ['title', 'eventId', 'eventName', 'assigneeId', 'assigneeName', 'dueDate', 'priority', 'status', 'notes'],
  guests: ['eventId', 'name', 'email', 'phone', 'rsvp', 'ticketType', 'checkedIn', 'notes', ...GUEST_EXTRA],
  transport: ['eventId', 'type', 'dateTime', 'from', 'to', 'vehicle', 'vehicleNumber', 'driverName', 'driverPhone', 'capacity', 'guestIds', 'guestNames', 'status', 'cost', 'notes'],
  crew: ['eventId', 'name', 'phone', 'email', 'department', 'role', 'callTime', 'endTime', 'location', 'status', 'notes'],
  schedule: ['eventId', 'title', 'type', 'date', 'startTime', 'endTime', 'location', 'owner', 'notes'],
  production: ['eventId', 'item', 'category', 'quantity', 'area', 'vendorId', 'vendorName', 'dueDate', 'status', 'cost', 'notes'],
  marketing: ['eventId', 'title', 'channel', 'status', 'launchDate', 'owner', 'budget', 'target', 'link', 'notes'],
  expenses: ['eventId', 'item', 'category', 'vendorId', 'vendorName', 'amount', 'paid', 'dueDate', 'notes'],
}
export const NUMBER_FIELDS = new Set(['capacity', 'budget', 'rating', 'guests', 'value', 'amount', 'plusOnes', 'cost', 'quantity', 'target'])
export const BOOL_FIELDS = new Set(['checkedIn', 'paid', 'pickupRequired', 'dropRequired'])
export const LIST_FIELDS = new Set(['guestIds'])
export const LONG_FIELDS = new Set(['notes', 'description', 'guestNames', 'message'])

export const LABEL_FIELD = { events: 'name', contacts: 'name', vendors: 'name', leads: 'title', tasks: 'title', guests: 'name', expenses: 'item', transport: 'to', crew: 'name', schedule: 'title', production: 'item', marketing: 'title' }
/** Sub-collections that belong to an event (deleted together with it). */
export const EVENT_CHILDREN = ['guests', 'tasks', 'expenses', 'transport', 'crew', 'schedule', 'production', 'marketing', 'rsvp']

export const optionOf = (list, value) => list.find((o) => o.value === value)
