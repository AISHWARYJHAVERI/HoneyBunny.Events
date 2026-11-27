// Seeds the LOCAL emulators with a demo org + realistic data for UI work.
//   npm run emulators   (in another terminal)
//   node scripts/seed-emulator.mjs
import { readFileSync } from 'node:fs'
import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator, doc, collection, writeBatch, serverTimestamp } from 'firebase/firestore'

const users = JSON.parse(readFileSync(new URL('../emulator-test-users.json', import.meta.url)))
const app = initializeApp({ apiKey: 'fake-api-key', projectId: 'eventflow-crm-2611', authDomain: 'eventflow-crm-2611.firebaseapp.com' })
const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const db = getFirestore(app); connectFirestoreEmulator(db, '127.0.0.1', 8080)

const { owner } = users
let cred
try { cred = await createUserWithEmailAndPassword(auth, owner.email, owner.password) } catch { cred = await signInWithEmailAndPassword(auth, owner.email, owner.password) }
const uid = cred.user.uid
await updateProfile(cred.user, { displayName: owner.name })

const orgId = doc(collection(db, 'orgs')).id
let b = writeBatch(db)
b.set(doc(db, 'orgs', orgId), { name: 'Aurora Events', ownerId: uid, currency: 'USD', countryCode: '91', createdAt: serverTimestamp() })
b.set(doc(db, 'orgs', orgId, 'members', uid), { uid, email: owner.email, displayName: owner.name, role: 'admin', joinedAt: serverTimestamp() })
b.set(doc(db, 'users', uid), { email: owner.email, displayName: owner.name, orgs: { [orgId]: 'Aurora Events' }, activeOrgId: orgId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true })
await b.commit()

const meta = { createdAt: serverTimestamp(), createdBy: uid, updatedAt: serverTimestamp(), updatedBy: uid }
const d = (days, time = '10:00') => { const x = new Date(); x.setDate(x.getDate() + days); return `${x.toISOString().slice(0, 10)}T${time}` }
const day = (days) => d(days).slice(0, 10)
const add = (name, data) => { const r = doc(collection(db, 'orgs', orgId, name)); b.set(r, { ...data, ...meta }); return r.id }

b = writeBatch(db)
const c1 = add('contacts', { name: 'Priya Shah', company: 'Nimbus Tech', email: 'priya@nimbus.test', phone: '+1 555 0101', type: 'client', notes: '' })
const c2 = add('contacts', { name: 'Daniel Okafor', company: 'Okafor & Sons', email: 'dan@okafor.test', phone: '+1 555 0102', type: 'client', notes: '' })
add('contacts', { name: 'Lena Fischer', company: 'Brightside Media', email: 'lena@brightside.test', phone: '', type: 'sponsor', notes: '' })
add('contacts', { name: 'Sam Rivera', company: '', email: 'sam@rivera.test', phone: '+1 555 0104', type: 'lead', notes: '' })
const v1 = add('vendors', { name: 'Golden Fork Catering', category: 'Catering', contactName: 'Maria', email: 'hello@goldenfork.test', phone: '+1 555 0201', website: 'goldenfork.test', rating: 5, notes: '' })
const v2 = add('vendors', { name: 'Lumen AV', category: 'AV / Tech', contactName: 'Theo', email: 'theo@lumen.test', phone: '', website: 'lumenav.test', rating: 4, notes: '' })
add('vendors', { name: 'Petal & Stem', category: 'Florist', contactName: 'Ivy', email: '', phone: '+1 555 0203', website: '', rating: 3, notes: '' })
const e1 = add('events', { name: 'Nimbus Tech Summit 2027', type: 'Conference', status: 'confirmed', startDate: d(12, '09:00'), endDate: d(13, '18:00'), venue: 'Harbor Convention Center', address: '1 Pier Ave', capacity: 400, budget: 60000, clientId: c1, clientName: 'Priya Shah', description: 'Two-day product and partner summit with keynotes, breakout tracks and an evening reception.' })
const e2 = add('events', { name: 'Okafor Wedding Reception', type: 'Wedding', status: 'planning', startDate: d(26, '17:00'), endDate: d(26, '23:30'), venue: 'The Glasshouse', address: '22 Garden Rd', capacity: 150, budget: 28000, clientId: c2, clientName: 'Daniel Okafor', description: '' })
add('events', { name: 'Brightside Launch Party', type: 'Party', status: 'in_progress', startDate: d(3, '19:00'), endDate: '', venue: 'Rooftop 9', address: '', capacity: 120, budget: 15000, clientId: '', clientName: '', description: '' })
add('events', { name: 'Winter Charity Gala', type: 'Fundraiser', status: 'completed', startDate: d(-20, '18:30'), endDate: '', venue: 'Grand Hotel Ballroom', address: '', capacity: 250, budget: 40000, clientId: '', clientName: '', description: '' })
await b.commit()

b = writeBatch(db)
const names = ['Ava Chen', 'Noah Patel', 'Mia Johnson', 'Liam Garcia', 'Zoe Kim', 'Ethan Brown', 'Isla Novak', 'Omar Haddad', 'Ruby Lee', 'Leo Rossi', 'Nora Silva', 'Kai Tanaka']
names.forEach((n, i) => add('guests', { eventId: i < 9 ? e1 : e2, name: n, email: `${n.split(' ')[0].toLowerCase()}@guest.test`, phone: i % 4 === 3 ? '' : i % 2 ? `98765 4${String(3200 + i)}` : `+1 555 01${String(10 + i)}`, rsvp: ['yes', 'yes', 'maybe', 'pending', 'no'][i % 5], ticketType: i % 4 === 0 ? 'VIP' : 'General', checkedIn: i % 3 === 0, notes: '' }))
add('expenses', { eventId: e1, item: 'Venue hire', category: 'Venue', vendorId: '', vendorName: '', amount: 22000, paid: true, dueDate: day(-5), notes: '' })
add('expenses', { eventId: e1, item: 'Catering (2 days)', category: 'Catering', vendorId: v1, vendorName: 'Golden Fork Catering', amount: 18500, paid: false, dueDate: day(7), notes: '' })
add('expenses', { eventId: e1, item: 'Stage AV package', category: 'Equipment', vendorId: v2, vendorName: 'Lumen AV', amount: 9400, paid: false, dueDate: day(9), notes: '' })
add('expenses', { eventId: e2, item: 'Florals', category: 'Decor', vendorId: '', vendorName: 'Petal & Stem', amount: 3200, paid: false, dueDate: day(20), notes: '' })
add('tasks', { title: 'Confirm keynote speakers', eventId: e1, eventName: 'Nimbus Tech Summit 2027', assigneeId: uid, assigneeName: owner.name, dueDate: day(-1), priority: 'high', status: 'in_progress', notes: '' })
add('tasks', { title: 'Send catering headcount', eventId: e1, eventName: 'Nimbus Tech Summit 2027', assigneeId: uid, assigneeName: owner.name, dueDate: day(4), priority: 'medium', status: 'todo', notes: '' })
add('tasks', { title: 'Book photographer', eventId: e2, eventName: 'Okafor Wedding Reception', assigneeId: '', assigneeName: '', dueDate: day(10), priority: 'medium', status: 'todo', notes: '' })
add('tasks', { title: 'Print badges', eventId: e1, eventName: 'Nimbus Tech Summit 2027', assigneeId: uid, assigneeName: owner.name, dueDate: day(8), priority: 'low', status: 'done', notes: '' })
add('leads', { title: 'Helix annual offsite', contactName: 'Grace Wu', email: 'grace@helix.test', phone: '', eventType: 'Corporate', eventDate: day(60), guests: 90, value: 32000, stage: 'proposal', source: 'Referral', notes: '' })
add('leads', { title: 'Patel 50th birthday', contactName: 'Raj Patel', email: '', phone: '+1 555 0301', eventType: 'Party', eventDate: day(40), guests: 60, value: 9000, stage: 'new', source: 'Website', notes: '' })
add('leads', { title: 'City Arts Festival', contactName: 'Jo Miller', email: 'jo@arts.test', phone: '', eventType: 'Festival', eventDate: day(120), guests: 2000, value: 85000, stage: 'negotiation', source: 'Email', notes: '' })
add('leads', { title: 'Brightside launch', contactName: 'Lena Fischer', email: '', phone: '', eventType: 'Party', eventDate: day(3), guests: 120, value: 15000, stage: 'won', source: 'Social media', notes: '' })
add('leads', { title: 'Startup meetup series', contactName: 'Ben Ode', email: '', phone: '', eventType: 'Workshop', eventDate: day(30), guests: 40, value: 4000, stage: 'contacted', source: 'Social media', notes: '' })
await b.commit()
console.log('Seeded org', orgId)
process.exit(0)
