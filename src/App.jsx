import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PageLoader, ToastProvider } from './components/ui'

// Every screen is its own small file, downloaded only when it is opened.
const Layout = lazy(() => import('./components/Layout'))
const Login = lazy(() => import('./pages/auth/Login'))
const Signup = lazy(() => import('./pages/auth/Signup'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))
const Onboarding = lazy(() => import('./pages/Onboarding'))
const PublicRsvp = lazy(() => import('./pages/PublicRsvp'))

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Events = lazy(() => import('./pages/Events'))
const EventDetail = lazy(() => import('./pages/EventDetail'))
const CalendarPage = lazy(() => import('./pages/Calendar'))
const Pipeline = lazy(() => import('./pages/Pipeline'))
const Contacts = lazy(() => import('./pages/Contacts'))
const Vendors = lazy(() => import('./pages/Vendors'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Team = lazy(() => import('./pages/Team'))
const Settings = lazy(() => import('./pages/Settings'))
const Logistics = lazy(() => import('./pages/Logistics'))

function PublicOnly({ children }) {
  const { user, loading } = useAuth()
  if (user === undefined) return <PageLoader />
  if (user && !loading) return <Navigate to="/" replace />
  return children
}
function RequireAuth({ children }) {
  const { user, profile } = useAuth()
  const loc = useLocation()
  if (user === undefined || (user && profile === undefined)) return <PageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return children
}
function RequireOrg({ children }) {
  const { user, org, membership, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <PageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (!org || !membership) return <Navigate to="/onboarding" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
            <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/rsvp/:orgId/:token" element={<PublicRsvp />} />
            <Route path="/onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />
            <Route element={<RequireOrg><Layout /></RequireOrg>}>
              <Route index element={<Suspense fallback={<PageLoader />}><Dashboard /></Suspense>} />
              <Route path="events" element={<Suspense fallback={<PageLoader />}><Events /></Suspense>} />
              <Route path="events/:id" element={<Suspense fallback={<PageLoader />}><EventDetail /></Suspense>} />
              <Route path="calendar" element={<Suspense fallback={<PageLoader />}><CalendarPage /></Suspense>} />
              <Route path="pipeline" element={<Suspense fallback={<PageLoader />}><Pipeline /></Suspense>} />
              <Route path="contacts" element={<Suspense fallback={<PageLoader />}><Contacts /></Suspense>} />
              <Route path="vendors" element={<Suspense fallback={<PageLoader />}><Vendors /></Suspense>} />
              <Route path="tasks" element={<Suspense fallback={<PageLoader />}><Tasks /></Suspense>} />
              <Route path="logistics" element={<Suspense fallback={<PageLoader />}><Logistics /></Suspense>} />
              <Route path="team" element={<Suspense fallback={<PageLoader />}><Team /></Suspense>} />
              <Route path="settings" element={<Suspense fallback={<PageLoader />}><Settings /></Suspense>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
