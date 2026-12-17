import { Navigate, Outlet } from 'react-router-dom'
import { FullPageLoader } from '../components/FullPageLoader'
import { useAuth } from './useAuth'

// Only for visitors who are not logged in (/login, /signup).
// Logged-in users are sent to /my-use-cases. This also handles the redirect
// right after a successful login or sign-up.
export function GuestRoute() {
  const { session, loading } = useAuth()

  if (loading) return <FullPageLoader />
  if (session) return <Navigate to="/my-use-cases" replace />
  return <Outlet />
}
