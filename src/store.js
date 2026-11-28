// Cloud Firestore client. Kept out of the startup bundle: the login page doesn't
// need it, so it is only loaded once someone is signed in (or a page that needs it opens).
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator, terminate, clearIndexedDbPersistence,
} from 'firebase/firestore'
import { app } from './firebase'

// Offline cache in IndexedDB: repeat visits render instantly from the device, then sync.
// Browsers without IndexedDB (some private modes) automatically fall back to memory.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === '1') {
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

/** Remove this device's cached data (called on sign-out so the next person can't see it). */
export async function wipeLocalData() {
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch (e) {
    console.warn('Could not clear local cache', e)
  }
}

export { doc, onSnapshot, setDoc, updateDoc, deleteField, serverTimestamp } from 'firebase/firestore'
