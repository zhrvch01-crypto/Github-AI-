import { Navigate, Outlet } from 'react-router-dom'
import { FullPageLoader } from '../components/FullPageLoader'
import { useAuth } from './useAuth'

// Only for logged-in users. Visitors are sent to /login.
// This only controls what the browser shows; real data protection is RLS.
export function ProtectedRoute() {
  const { session, loading } = useAuth()

  if (loading) return <FullPageLoader />
  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}
