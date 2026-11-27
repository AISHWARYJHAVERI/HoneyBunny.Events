import { useEffect, useState } from 'react'
import {
  collection, doc, onSnapshot, orderBy, query, where, serverTimestamp, writeBatch, getDocs, limit as qLimit,
} from 'firebase/firestore'
import { db } from '../firebase'
import { FIELDS, NUMBER_FIELDS, BOOL_FIELDS, LONG_FIELDS, LABEL_FIELD } from './schema'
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
    else out[k] = String(v ?? '').trim().slice(0, LONG_FIELDS.has(k) ? 5000 : k.endsWith('Date') ? 30 : 500)
  }
  return out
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
  activity(batch, ctx, 'created', name, ref.id, payload[LABEL_FIELD[name]])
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
  if (log) activity(batch, ctx, 'updated', name, id, label ?? payload[LABEL_FIELD[name]])
  await batch.commit()
}

export async function deleteRecord(ctx, name, id, label) {
  const batch = writeBatch(db)
  batch.delete(doc(db, 'orgs', ctx.orgId, name, id))
  activity(batch, ctx, 'deleted', name, id, label)
  await batch.commit()
}

/** Delete an event together with its guests, tasks and expenses. */
export async function deleteEventCascade(ctx, eventId, label) {
  const refs = []
  for (const sub of ['guests', 'tasks', 'expenses']) {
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

export const isUpcoming = (dateStr) => {
  if (!dateStr) return false
  const d = new Date(dateStr.length === 10 ? `${dateStr}T23:59` : dateStr)
  return d.getTime() >= Date.now() - 12 * 3600 * 1000
}

export { tsToDate }
