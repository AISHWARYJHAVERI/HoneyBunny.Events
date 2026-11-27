import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Firebase web config is public by design; access is enforced by Auth + Firestore Security Rules.
const firebaseConfig = {
  apiKey: 'AIzaSyArNjOFzrLDrl11gxeH5EEtqAuit2e6gDg',
  authDomain: 'eventflow-crm-2611.firebaseapp.com',
  projectId: 'eventflow-crm-2611',
  storageBucket: 'eventflow-crm-2611.firebasestorage.app',
  messagingSenderId: '198095448239',
  appId: '1:198095448239:web:7c09709cf16d8d179b4c5a',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)

// Local development against the Firebase Emulator Suite: `npm run dev:emu`
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === '1') {
  const { connectAuthEmulator } = await import('firebase/auth')
  const { connectFirestoreEmulator } = await import('firebase/firestore')
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
