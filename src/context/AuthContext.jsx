import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { deleteField, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = resolving
  const [profile, setProfile] = useState(undefined)
  const [membership, setMembership] = useState(undefined)
  const [org, setOrg] = useState(undefined)
  const [tick, force] = useState(0)
  const [resolvedFor, setResolvedFor] = useState(null) // org id whose membership/org state is final

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u)
    if (!u) { setProfile(null); setMembership(null); setOrg(null) }
  }), [])

  // User profile document
  useEffect(() => {
    if (!user) return undefined
    setProfile(undefined)
    const ref = doc(db, 'users', user.uid)
    return onSnapshot(ref, (snap) => {
      if (!snap.exists()) {
        if (snap.metadata.fromCache) return // offline: wait for the server instead of assuming a new user
        setDoc(ref, { email: (user.email || '').toLowerCase(), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true })
          .catch((e) => { console.error(e); setProfile(null) })
        return
      }
      setProfile({ id: snap.id, ...snap.data() })
    }, (e) => { console.error('profile', e); setProfile(null) })
  }, [user])

  const activeOrgId = profile?.activeOrgId || null

  // Membership + organisation of the active org
  useEffect(() => {
    if (!user || !activeOrgId) { setMembership(null); setOrg(null); return undefined }
    setMembership(undefined); setOrg(undefined)
    let unsubOrg = null
    let retry = null
    let alive = true
    const listenOrg = (attempt = 0) => {
      unsubOrg = onSnapshot(doc(db, 'orgs', activeOrgId), (o) => { setOrg(o.exists() ? { id: o.id, ...o.data() } : null); setResolvedFor(activeOrgId) }, (e) => {
        unsubOrg = null
        // A just-committed membership can take a moment to be visible to rules; retry briefly.
        if (alive && attempt < 4) retry = setTimeout(() => { retry = null; listenOrg(attempt + 1) }, 400 * (attempt + 1))
        else { console.error('org', e); setOrg(null); setResolvedFor(activeOrgId) }
      })
    }
    const unsubMem = onSnapshot(doc(db, 'orgs', activeOrgId, 'members', user.uid), { includeMetadataChanges: true }, (snap) => {
      // Wait until the membership is confirmed by the server (not just an optimistic local write).
      if (snap.metadata.hasPendingWrites) return
      if (!snap.exists()) {
        if (snap.metadata.fromCache) return
        setMembership(null); setOrg(null); setResolvedFor(activeOrgId)
        if (unsubOrg) { unsubOrg(); unsubOrg = null }
        // Access was revoked (or the org is gone): drop it from the profile.
        updateDoc(doc(db, 'users', user.uid), { [`orgs.${activeOrgId}`]: deleteField(), activeOrgId: null, updatedAt: serverTimestamp() }).catch(() => {})
        return
      }
      setMembership({ id: snap.id, ...snap.data() })
      if (!unsubOrg && !retry) listenOrg()
    }, (e) => { console.error('membership', e); setMembership(null); setOrg(null); setResolvedFor(activeOrgId) })
    return () => { alive = false; clearTimeout(retry); unsubMem(); if (unsubOrg) unsubOrg() }
  }, [user, activeOrgId])

  const value = useMemo(() => {
    const name = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'User'
    return {
      user, profile, membership, org,
      orgId: org?.id || null,
      role: membership?.role || null,
      name,
      currency: org?.currency || 'USD',
      ctx: user && org ? { orgId: org.id, uid: user.uid, name } : null,
      loading: user === undefined || (user && profile === undefined) || (!!activeOrgId && resolvedFor !== activeOrgId),
      async refreshUser() {
        if (!auth.currentUser) return
        await auth.currentUser.reload()
        await auth.currentUser.getIdToken(true)
        setUser(auth.currentUser)
        force((n) => n + 1)
      },
      async switchOrg(orgId) {
        await updateDoc(doc(db, 'users', user.uid), { activeOrgId: orgId, updatedAt: serverTimestamp() })
      },
      logout: () => signOut(auth),
    }
  }, [user, profile, membership, org, activeOrgId, tick, resolvedFor])

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
