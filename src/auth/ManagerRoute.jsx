import { Navigate, Outlet } from 'react-router-dom'
import { FullPageLoader } from '../components/FullPageLoader'
import { useAuth } from './useAuth'

// Only for managers. Everyone else is sent to /my-use-cases.
// Place inside ProtectedRoute. This only controls what the browser shows;
// RLS decides which data a user can actually read and change.
export function ManagerRoute() {
  const { isManager, loading } = useAuth()

  if (loading) return <FullPageLoader />
  if (!isManager) return <Navigate to="/my-use-cases" replace />
  return <Outlet />
}
