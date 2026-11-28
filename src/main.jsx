import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// After a new deploy, a browser holding the previous version can fail to load a page
// chunk that no longer exists. Reload once to pick up the latest version instead of
// showing a blank screen.
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault()
  const key = 'hunnybunny.reloadedAt'
  const last = Number(sessionStorage.getItem(key) || 0)
  if (Date.now() - last > 30000) {
    sessionStorage.setItem(key, String(Date.now()))
    window.location.reload()
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
