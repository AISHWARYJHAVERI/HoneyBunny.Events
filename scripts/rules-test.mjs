// Security-rules test suite. Runs against the LOCAL emulators only:
//   npm run emulators   (in another terminal)
//   npm run test:rules
import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, sendEmailVerification, applyActionCode } from 'firebase/auth'
import {
  getFirestore, connectFirestoreEmulator, doc, collection, collectionGroup, setDoc, getDoc, getDocs, updateDoc, deleteDoc,
  writeBatch, serverTimestamp, query, where,
} from 'firebase/firestore'

const PROJECT = 'eventflow-crm-2611'
const AUTH = 'http://127.0.0.1:9099'
const run = Date.now().toString(36)
let pass = 0; let fail = 0

function client(name) {
  const app = initializeApp({ apiKey: 'fake-api-key', projectId: PROJECT, authDomain: `${PROJECT}.firebaseapp.com` }, name)
  const auth = getAuth(app); connectAuthEmulator(auth, AUTH, { disableWarnings: true })
  const db = getFirestore(app); connectFirestoreEmulator(db, '127.0.0.1', 8080)
  return { auth, db }
}
async function user(name, verify) {
  const c = client(name)
  const email = `${name}-${run}@eventflow.test`
  const { user: u } = await createUserWithEmailAndPassword(c.auth, email, `Pw-${run}-x1`)
  if (verify) {
    await sendEmailVerification(u)
    const codes = await (await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()
    const code = codes.oobCodes.reverse().find((x) => x.email === email && x.requestType === 'VERIFY_EMAIL')
    await applyActionCode(c.auth, code.oobCode)
    await u.reload(); await u.getIdToken(true)
  }
  return { ...c, uid: u.uid, email, name }
}
async function expect(label, shouldPass, fn) {
  try {
    await fn()
    if (shouldPass) { pass++; console.log(`  ✓ ${label}`) } else { fail++; console.log(`  ✗ ${label} — was ALLOWED but should be denied`) }
  } catch (e) {
    if (!shouldPass && /permission|PERMISSION_DENIED|insufficient/i.test(String(e?.code || e?.message))) { pass++; console.log(`  ✓ ${label} (denied)`) } else if (!shouldPass) { fail++; console.log(`  ✗ ${label} — unexpected error: ${e.message}`) } else { fail++; console.log(`  ✗ ${label} — ${e.code || e.message}`) }
  }
}
const allow = (l, f) => expect(l, true, f)
const deny = (l, f) => expect(l, false, f)
const meta = (uid) => ({ createdAt: serverTimestamp(), createdBy: uid, updatedAt: serverTimestamp(), updatedBy: uid })

const owner = await user('owner', true)
const mem = await user('member', true)
const view = await user('viewer', true)
const unverified = await user('unverified', false)
const outsider = await user('outsider', true)

const orgId = doc(collection(owner.db, 'orgs')).id
console.log('\nOrganization bootstrap')
await deny('outsider cannot claim admin membership of an org they do not own', async () => {
  const b = writeBatch(outsider.db)
  b.set(doc(outsider.db, 'orgs', orgId, 'members', outsider.uid), { uid: outsider.uid, email: outsider.email, displayName: 'x', role: 'admin', joinedAt: serverTimestamp() })
  await b.commit()
})
await allow('owner creates org + admin membership atomically', async () => {
  const b = writeBatch(owner.db)
  b.set(doc(owner.db, 'orgs', orgId), { name: 'Rules Test Org', ownerId: owner.uid, currency: 'USD', createdAt: serverTimestamp() })
  b.set(doc(owner.db, 'orgs', orgId, 'members', owner.uid), { uid: owner.uid, email: owner.email, displayName: 'Owner', role: 'admin', joinedAt: serverTimestamp() })
  b.set(doc(owner.db, 'users', owner.uid), { email: owner.email, orgs: { [orgId]: 'Rules Test Org' }, activeOrgId: orgId, updatedAt: serverTimestamp() }, { merge: true })
  await b.commit()
})
await deny('org cannot be created with a forged ownerId', () => setDoc(doc(outsider.db, 'orgs', `forged-${run}`), { name: 'X', ownerId: owner.uid, createdAt: serverTimestamp() }))

console.log('\nInvitations')
const inv = (c, role) => setDoc(doc(owner.db, 'orgs', orgId, 'invites', c.email), { email: c.email, role, orgId, orgName: 'Rules Test Org', invitedBy: owner.uid, invitedByName: 'Owner', createdAt: serverTimestamp() })
await allow('admin invites member', () => inv(mem, 'member'))
await allow('admin invites viewer', () => inv(view, 'viewer'))
await allow('admin invites unverified user', () => inv(unverified, 'member'))
await deny('non-admin cannot create invitations', () => setDoc(doc(mem.db, 'orgs', orgId, 'invites', `x-${run}@a.test`), { email: `x-${run}@a.test`, role: 'admin', orgId, invitedBy: mem.uid, createdAt: serverTimestamp() }))
await allow('verified invitee can find their invites via collection-group query', async () => {
  const s = await getDocs(query(collectionGroup(mem.db, 'invites'), where('email', '==', mem.email)))
  if (s.size !== 1) throw new Error(`expected 1 invite, got ${s.size}`)
})
await deny("outsider cannot list someone else's invites", () => getDocs(query(collectionGroup(outsider.db, 'invites'), where('email', '==', mem.email))))
const join = (c, role) => {
  const b = writeBatch(c.db)
  b.set(doc(c.db, 'orgs', orgId, 'members', c.uid), { uid: c.uid, email: c.email, displayName: c.name, role, joinedAt: serverTimestamp() })
  b.delete(doc(c.db, 'orgs', orgId, 'invites', c.email))
  return b.commit()
}
await deny('unverified email cannot accept an invitation', () => join(unverified, 'member'))
await deny('invitee cannot escalate the invited role to admin', () => join(mem, 'admin'))
await deny('uninvited outsider cannot join', () => join(outsider, 'member'))
await allow('member accepts invite with the invited role', () => join(mem, 'member'))
await allow('viewer accepts invite with the invited role', () => join(view, 'viewer'))

console.log('\nTenant isolation')
await deny('outsider cannot read the org', () => getDoc(doc(outsider.db, 'orgs', orgId)))
await deny('outsider cannot list events', () => getDocs(collection(outsider.db, 'orgs', orgId, 'events')))
await deny('outsider cannot list members', () => getDocs(collection(outsider.db, 'orgs', orgId, 'members')))
await deny("user cannot read another user's profile", () => getDoc(doc(outsider.db, 'users', owner.uid)))
await allow('member reads events', () => getDocs(collection(mem.db, 'orgs', orgId, 'events')))

console.log('\nRole permissions')
const evRef = doc(collection(mem.db, 'orgs', orgId, 'events'))
await allow('member creates an event', () => setDoc(evRef, { name: 'Gala', status: 'planning', startDate: '2027-02-01T19:00', capacity: 100, budget: 5000, ...meta(mem.uid) }))
await allow('member updates an event', () => updateDoc(evRef, { status: 'confirmed', updatedAt: serverTimestamp(), updatedBy: mem.uid }))
await deny('member cannot delete an event', () => deleteDoc(evRef))
await deny('viewer cannot create a contact', () => setDoc(doc(collection(view.db, 'orgs', orgId, 'contacts')), { name: 'X', ...meta(view.uid) }))
await deny('viewer cannot update an event', () => updateDoc(doc(view.db, 'orgs', orgId, 'events', evRef.id), { status: 'cancelled', updatedAt: serverTimestamp(), updatedBy: view.uid }))
await allow('viewer can read events', () => getDocs(collection(view.db, 'orgs', orgId, 'events')))
await deny('member cannot promote themselves to admin', () => updateDoc(doc(mem.db, 'orgs', orgId, 'members', mem.uid), { role: 'admin' }))
await allow('admin sets a default country code', () => updateDoc(doc(owner.db, 'orgs', orgId), { countryCode: '91' }))
await deny('country code must be digits only', () => updateDoc(doc(owner.db, 'orgs', orgId), { countryCode: '+91x' }))
await deny('member cannot change org settings', () => updateDoc(doc(mem.db, 'orgs', orgId), { name: 'Hijacked' }))
await allow('member can update own display name', () => updateDoc(doc(mem.db, 'orgs', orgId, 'members', mem.uid), { displayName: 'Marco M.' }))
await allow('admin promotes member to manager', () => updateDoc(doc(owner.db, 'orgs', orgId, 'members', mem.uid), { role: 'manager' }))
await allow('manager can delete an event', () => deleteDoc(doc(mem.db, 'orgs', orgId, 'events', evRef.id)))
await allow('admin promotes viewer to admin', () => updateDoc(doc(owner.db, 'orgs', orgId, 'members', view.uid), { role: 'admin' }))
await deny('another admin cannot demote the owner', () => updateDoc(doc(view.db, 'orgs', orgId, 'members', owner.uid), { role: 'viewer' }))
await deny('another admin cannot remove the owner', () => deleteDoc(doc(view.db, 'orgs', orgId, 'members', owner.uid)))
await deny('owner cannot leave (would orphan org)', () => deleteDoc(doc(owner.db, 'orgs', orgId, 'members', owner.uid)))

console.log('\nData integrity')
await deny('unknown fields are rejected', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'events')), { name: 'X', isAdmin: true, ...meta(mem.uid) }))
await deny('createdBy cannot be spoofed', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'events')), { name: 'X', ...meta(owner.uid) }))
await deny('invalid enum values are rejected', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'events')), { name: 'X', status: 'hacked', ...meta(mem.uid) }))
await deny('negative amounts are rejected', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'expenses')), { eventId: 'e1', item: 'X', amount: -50, ...meta(mem.uid) }))
await deny('oversized text is rejected', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'contacts')), { name: 'x'.repeat(600), ...meta(mem.uid) }))
await deny('guests must reference an event', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'guests')), { name: 'X', ...meta(mem.uid) }))

console.log('\nAudit log')
const actRef = doc(collection(mem.db, 'orgs', orgId, 'activity'))
await allow('member writes an activity entry as themselves', () => setDoc(actRef, { actorId: mem.uid, actorName: 'M', action: 'created', entity: 'events', entityId: 'x', label: 'x', createdAt: serverTimestamp() }))
await allow('member logs a WhatsApp message in the audit log', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'activity')), { actorId: mem.uid, actorName: 'M', action: 'messaged', entity: 'guests', entityId: 'g1', label: 'WhatsApp to Ava', createdAt: serverTimestamp() }))
await deny('activity cannot be forged as another user', () => setDoc(doc(collection(mem.db, 'orgs', orgId, 'activity')), { actorId: owner.uid, actorName: 'O', action: 'deleted', entity: 'events', entityId: 'x', label: 'x', createdAt: serverTimestamp() }))
await deny('activity entries cannot be edited', () => updateDoc(actRef, { label: 'tampered' }))
await deny('activity entries cannot be deleted (even by admin)', () => deleteDoc(doc(owner.db, 'orgs', orgId, 'activity', actRef.id)))

console.log('\nMembership removal')
await allow('admin removes a member', () => deleteDoc(doc(owner.db, 'orgs', orgId, 'members', mem.uid)))
await deny('removed member immediately loses read access', () => getDocs(collection(mem.db, 'orgs', orgId, 'events')))

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
