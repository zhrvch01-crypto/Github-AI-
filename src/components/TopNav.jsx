import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'

function linkClass({ isActive }) {
  return (
    'rounded-md px-3 py-2 text-sm font-medium ' +
    (isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100')
  )
}

// Top navigation for logged-in pages. Review and Dashboard only for managers.
export function TopNav() {
  const { profile, user, isManager } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    // Clears the local session even if the server can't be reached.
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <NavLink to="/my-use-cases" className={linkClass}>
          My use cases
        </NavLink>
        {isManager && (
          <>
            <NavLink to="/review" className={linkClass}>
              Review
            </NavLink>
            <NavLink to="/dashboard" className={linkClass}>
              Dashboard
            </NavLink>
          </>
        )}

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm text-slate-500 sm:inline">
            {profile?.full_name || user?.email}
            {isManager && ' · Manager'}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100 disabled:opacity-60"
          >
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </nav>
    </header>
  )
}
