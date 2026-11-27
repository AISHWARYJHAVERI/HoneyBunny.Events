import { EVENT_STATUS, EVENT_TYPES } from '../lib/schema'

export function eventFields(contacts = []) {
  return [
    { name: 'name', label: 'Event name', required: true, span: 2, placeholder: 'Annual Tech Summit 2027' },
    { name: 'type', label: 'Type', type: 'select', options: EVENT_TYPES },
    { name: 'status', label: 'Status', type: 'select', options: EVENT_STATUS, default: 'planning', required: true },
    { name: 'startDate', label: 'Starts', type: 'datetime-local', required: true },
    { name: 'endDate', label: 'Ends', type: 'datetime-local' },
    { name: 'venue', label: 'Venue', placeholder: 'Grand Ballroom' },
    { name: 'address', label: 'Address', placeholder: '123 Main St, City' },
    { name: 'capacity', label: 'Capacity', type: 'number', min: 0, placeholder: '200' },
    { name: 'budget', label: 'Budget', type: 'number', min: 0, step: 'any', placeholder: '25000' },
    { name: 'clientId', label: 'Client', type: 'select', span: 2, options: contacts.map((c) => ({ value: c.id, label: c.company ? `${c.name} — ${c.company}` : c.name })) },
    { name: 'description', label: 'Description', type: 'textarea', span: 2, rows: 4 },
  ]
}

export function withClientName(values, contacts) {
  const c = contacts.find((x) => x.id === values.clientId)
  return { ...values, clientName: c ? c.name : '' }
}
