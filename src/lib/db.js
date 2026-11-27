import { useEffect, useState } from 'react'
import {
  collection, doc, onSnapshot, orderBy, query, where, serverTimestamp, writeBatch, getDocs, limit as qLimit,
} from 'firebase/firestore'
import { db } from '../firebase'
import { FIELDS, NUMBER_FIELDS, BOOL_FIELDS, LONG_FIELDS, LIST_FIELDS, LABEL_FIELD, EVENT_CHILDREN, TRIP_TYPES } from './schema'
import { tsToDate } from './format'

function sortValue(v) {
  if (v == null) return ''
  if (typeof v === 'object' && typeof v.toMillis === 'function') return v.toMillis()
  return v
}
export function sortBy(list, key, dir = 'asc') {
  const m = dir === 'desc' ? -1 : 1
  return [...list].sort((a, b) => {
    const x = sortValue(a[key]); const y = sortValue(b[key])
    if (x === y) return 0
    if (x === '') return 1
    if (y === '') return -1
    return x > y ? m : -m
  })
}

/** Live subscription to orgs/{orgId}/{name}. With `where`, results are sorted client-side (no composite index needed). */
export function useCollection(orgId, name, { order = 'createdAt', dir = 'desc', filter = null, enabled = true, max = null, queryOrder = 'createdAt' } = {}) {
  const [state, setState] = useState({ data: [], loading: true, error: null })
  const key = JSON.stringify([orgId, name, order, dir, filter, enabled, max, queryOrder])
  useEffect(() => {
    if (!orgId || !enabled) { setState({ data: [], loading: false, error: null }); return undefined }
    setState((s) => ({ ...s, loading: true }))
    const col = collection(db, 'orgs', orgId, name)
    // Server-side order is always on a field every doc has; display order is applied client-side.
    const parts = filter ? [where(...filter)] : [orderBy(queryOrder, 'desc')]
    if (max) parts.push(qLimit(max))
    return onSnapshot(query(col, ...parts), (snap) => {
      let data = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))
      if (filter || order !== queryOrder || dir !== 'desc') data = sortBy(data, order, dir)
      setState({ data, loading: false, error: null })
    }, (error) => {
      console.error(`[${name}]`, error)
      setState({ data: [], loading: false, error })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}

export function useDocument(orgId, name, id) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  useEffect(() => {
    if (!orgId || !id) return undefined
    setState({ data: null, loading: true, error: null })
    return onSnapshot(doc(db, 'orgs', orgId, name, id), (s) => {
      setState({ data: s.exists() ? { id: s.id, ...s.data({ serverTimestamps: 'estimate' }) } : null, loading: false, error: null })
    }, (error) => setState({ data: null, loading: false, error }))
  }, [orgId, name, id])
  return state
}

/** Whitelist + coerce fields so writes always match the security rules. */
export function clean(name, data) {
  const out = {}
  for (const k of FIELDS[name]) {
    if (!(k in data)) continue
    const v = data[k]
    if (NUMBER_FIELDS.has(k)) {
      const n = Number(v)
      out[k] = Number.isFinite(n) && n >= 0 ? Math.min(n, 999999999999) : 0
    } else if (BOOL_FIELDS.has(k)) out[k] = !!v
    else if (LIST_FIELDS.has(k)) out[k] = (Array.isArray(v) ? v : []).map((x) => String(x).slice(0, 100)).filter(Boolean).slice(0, 100)
    else out[k] = String(v ?? '').trim().slice(0, LONG_FIELDS.has(k) ? 5000 : k.endsWith('Date') ? 30 : 500)
  }
  return out
}

/** Human-readable label for the audit log. */
export function labelOf(name, p) {
  if (name === 'transport') return `${TRIP_TYPES.find((t) => t.value === p.type)?.label || 'Trip'}${p.from || p.to ? `: ${p.from || '?'} → ${p.to || '?'}` : ''}`
  return p[LABEL_FIELD[name]]
}

function activity(batch, ctx, action, entity, entityId, label) {
  const ref = doc(collection(db, 'orgs', ctx.orgId, 'activity'))
  batch.set(ref, {
    actorId: ctx.uid, actorName: (ctx.name || '').slice(0, 100), action, entity, entityId: entityId || '',
    label: String(label || '').slice(0, 200), createdAt: serverTimestamp(),
  })
}

export async function logActivity(ctx, action, entity, entityId, label) {
  const batch = writeBatch(db)
  activity(batch, ctx, action, entity, entityId, label)
  try { await batch.commit() } catch (e) { console.warn('activity log failed', e) }
}

export async function createRecord(ctx, name, data) {
  const batch = writeBatch(db)
  const ref = doc(collection(db, 'orgs', ctx.orgId, name))
  const payload = clean(name, data)
  batch.set(ref, { ...payload, createdAt: serverTimestamp(), createdBy: ctx.uid, updatedAt: serverTimestamp(), updatedBy: ctx.uid })
  activity(batch, ctx, 'created', name, ref.id, labelOf(name, payload))
  await batch.commit()
  return ref.id
}

export async function createMany(ctx, name, rows) {
  for (let i = 0; i < rows.length; i += 400) {
    const batch = writeBatch(db)
    rows.slice(i, i + 400).forEach((r) => {
      const ref = doc(collection(db, 'orgs', ctx.orgId, name))
      batch.set(ref, { ...clean(name, r), createdAt: serverTimestamp(), createdBy: ctx.uid, updatedAt: serverTimestamp(), updatedBy: ctx.uid })
    })
    if (i === 0) activity(batch, ctx, 'created', name, '', `${rows.length} ${name}`)
    await batch.commit()
  }
}

export async function updateRecord(ctx, name, id, data, { log = true, label } = {}) {
  const batch = writeBatch(db)
  const payload = clean(name, data)
  batch.update(doc(db, 'orgs', ctx.orgId, name, id), { ...payload, updatedAt: serverTimestamp(), updatedBy: ctx.uid })
  if (log) activity(batch, ctx, 'updated', name, id, label ?? labelOf(name, payload))
  await batch.commit()
}

export async function deleteRecord(ctx, name, id, label) {
  const batch = writeBatch(db)
  batch.delete(doc(db, 'orgs', ctx.orgId, name, id))
  activity(batch, ctx, 'deleted', name, id, label)
  await batch.commit()
}

/** Delete an event together with everything that belongs to it. */
export async function deleteEventCascade(ctx, eventId, label) {
  const refs = []
  for (const sub of EVENT_CHILDREN) {
    const snap = await getDocs(query(collection(db, 'orgs', ctx.orgId, sub), where('eventId', '==', eventId)))
    snap.forEach((d) => refs.push(d.ref))
  }
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db)
    refs.slice(i, i + 450).forEach((r) => batch.delete(r))
    await batch.commit()
  }
  await deleteRecord(ctx, 'events', eventId, label)
}

/* ---------- RSVP links ---------- */
export function newRsvpToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(18))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export const rsvpUrl = (orgId, token) => `${window.location.origin}/rsvp/${orgId}/${token}`

function rsvpSnapshot(guest, ev, orgName) {
  return {
    guestName: String(guest.name || '').slice(0, 200), eventName: String(ev.name || '').slice(0, 200),
    eventDate: String(ev.startDate || '').slice(0, 30), venue: String(ev.venue || '').slice(0, 200),
    address: String(ev.address || '').slice(0, 500), orgName: String(orgName || '').slice(0, 100),
  }
}

/**
 * Create public RSVP links for guests that don't have one yet.
 * Each link is an unguessable token doc at orgs/{orgId}/rsvp/{token} holding a
 * snapshot of event details; the guest doc keeps the token so staff can share it.
 */
export async function ensureRsvpLinks(ctx, ev, guests, orgName) {
  const missing = guests.filter((g) => !g.rsvpToken)
  const tokens = {}
  for (let i = 0; i < missing.length; i += 200) {
    const batch = writeBatch(db)
    missing.slice(i, i + 200).forEach((g) => {
      const token = newRsvpToken()
      tokens[g.id] = token
      batch.set(doc(db, 'orgs', ctx.orgId, 'rsvp', token), {
        eventId: ev.id, guestId: g.id, ...rsvpSnapshot(g, ev, orgName),
        rsvp: g.rsvp || 'pending', plusOnes: Number(g.plusOnes) || 0, dietary: '', message: '',
        arrivalDate: '', arrivalTime: '', arrivalMode: '', travelNumber: '', pickupRequired: false,
        respondedAt: null, createdAt: serverTimestamp(), createdBy: ctx.uid,
      })
      batch.update(doc(db, 'orgs', ctx.orgId, 'guests', g.id), { rsvpToken: token, updatedAt: serverTimestamp(), updatedBy: ctx.uid })
    })
    await batch.commit()
  }
  return tokens
}

/** Refresh the event details shown on existing RSVP pages (after editing the event). */
export async function refreshRsvpLinks(ctx, ev, guests, orgName) {
  const withLinks = guests.filter((g) => g.rsvpToken)
  for (let i = 0; i < withLinks.length; i += 400) {
    const batch = writeBatch(db)
    withLinks.slice(i, i + 400).forEach((g) => batch.update(doc(db, 'orgs', ctx.orgId, 'rsvp', g.rsvpToken), rsvpSnapshot(g, ev, orgName)))
    await batch.commit()
  }
}

export async function deleteGuest(ctx, guest) {
  const batch = writeBatch(db)
  batch.delete(doc(db, 'orgs', ctx.orgId, 'guests', guest.id))
  if (guest.rsvpToken) batch.delete(doc(db, 'orgs', ctx.orgId, 'rsvp', guest.rsvpToken))
  activity(batch, ctx, 'deleted', 'guests', guest.id, guest.name)
  await batch.commit()
}

export const isUpcoming = (dateStr) => {
  if (!dateStr) return false
  const d = new Date(dateStr.length === 10 ? `${dateStr}T23:59` : dateStr)
  return d.getTime() >= Date.now() - 12 * 3600 * 1000
}

export { tsToDate }
