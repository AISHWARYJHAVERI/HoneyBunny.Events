import { fmtDateTime, fmtDate } from './format'

/**
 * Normalise a phone number to WhatsApp's international digits-only format.
 * "+91 98765 43210" -> "919876543210". Local numbers ("098765 43210") get the
 * org's default country code. Returns null when the number can't be used.
 */
export function toWhatsAppNumber(raw, defaultCountryCode = '') {
  if (!raw) return null
  let s = String(raw).trim()
  const intl = s.startsWith('+') || s.startsWith('00')
  let digits = s.replace(/\D/g, '')
  if (s.startsWith('00')) digits = digits.slice(2)
  if (!intl) {
    const cc = String(defaultCountryCode || '').replace(/\D/g, '')
    if (cc && !digits.startsWith(cc)) digits = cc + digits.replace(/^0+/, '')
    else if (!cc && digits.length <= 10) return null // ambiguous without a country code
  }
  return digits.length >= 8 && digits.length <= 15 ? digits : null
}

/** Official click-to-chat link. Opens the WhatsApp app on phones, WhatsApp Web/Desktop on computers. */
export const waLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`

export function fillTemplate(text, vars) {
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined && vars[k] !== '' ? String(vars[k]) : '')).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function eventVars(e, org) {
  return {
    event: e?.name || '',
    date: e?.startDate ? fmtDateTime(e.startDate) : 'date to be confirmed',
    day: e?.startDate ? fmtDate(e.startDate) : '',
    venue: e?.venue || 'venue to be confirmed',
    address: e?.address ? `, ${e.address}` : '',
    org: org?.name || '',
  }
}

export const TEMPLATES = {
  guest: [
    { id: 'invite', label: 'Invitation', text: 'Hi {name}! 🎉\n\nYou are invited to *{event}*.\n📅 {date}\n📍 {venue}{address}\n\nPlease reply *YES*, *NO* or *MAYBE* to confirm your attendance.\n\n— {org}' },
    { id: 'rsvp', label: 'RSVP reminder', text: 'Hi {name}, a friendly reminder to confirm your attendance for *{event}* on {date}.\n\nJust reply *YES* or *NO*. Thank you! 🙏\n\n— {org}' },
    { id: 'reminder', label: 'Event reminder', text: 'Hi {name}, see you soon at *{event}*! ✨\n\n📅 {date}\n📍 {venue}{address}\n\nPlease show this message at check-in.\n\n— {org}' },
    { id: 'update', label: 'Schedule update', text: 'Hi {name}, an update about *{event}*:\n\n📅 {date}\n📍 {venue}{address}\n\nReply here if you have any questions.\n\n— {org}' },
    { id: 'thanks', label: 'Thank you', text: 'Thank you for joining us at *{event}*, {name}! 💜 We hope you had a wonderful time.\n\n— {org}' },
  ],
  client: [
    { id: 'status', label: 'Event status update', text: 'Hi {name}, here is a quick update on *{event}*:\n\n• Status: {status}\n• Date: {date}\n• Venue: {venue}{address}\n• Guests confirmed: {confirmed} of {invited}\n\nLet me know if you would like to change anything.\n\n— {sender}, {org}' },
    { id: 'hello', label: 'General message', text: 'Hi {name}, this is {sender} from {org}. ' },
  ],
  contact: [
    { id: 'hello', label: 'General message', text: 'Hi {name}, this is {sender} from {org}. ' },
    { id: 'meeting', label: 'Schedule a call', text: 'Hi {name}, this is {sender} from {org}. Would you have 15 minutes this week for a quick call? Let me know a time that suits you.' },
  ],
  lead: [
    { id: 'followup', label: 'Follow-up', text: 'Hi {name}, thank you for your interest in {org} for *{title}*{eventDate}. Could we schedule a quick call to discuss the details and your budget?\n\n— {sender}' },
    { id: 'proposal', label: 'Proposal sent', text: 'Hi {name}, we have shared our proposal for *{title}*. Happy to walk you through it or adjust anything — just reply here.\n\n— {sender}, {org}' },
    { id: 'won', label: 'Booking confirmed', text: 'Hi {name}, great news — *{title}* is confirmed! 🎉 We will be in touch shortly with the next steps.\n\n— {sender}, {org}' },
  ],
  vendor: [
    { id: 'booking', label: 'Booking request', text: 'Hi {name}, this is {sender} from {org}. We would like to check your availability for an upcoming event. Could you share your rates and availability?' },
    { id: 'confirm', label: 'Confirm services', text: 'Hi {name}, this is {sender} from {org}. Please confirm your services for our upcoming event and share the final invoice. Thank you!' },
  ],
}
