import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { AuthContext } from './AuthContext'

// Keeps the current Supabase session and the user's profile in React state.
// `loading` stays true until the stored session (and, when logged in, the
// profile) has been loaded, so pages never flash the login page or the wrong
// navigation on refresh.
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(Boolean(supabase))
  // { userId, data } — userId tells which user the profile was loaded for
  const [profileState, setProfileState] = useState({ userId: null, data: null })

  useEffect(() => {
    if (!supabase) return

    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setSessionLoading(false)
    })

    // Fires on sign-in, sign-out and token refresh.
    // Keep this callback synchronous: awaiting Supabase calls here can deadlock.
    // The profile is loaded in the effect below instead.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return
      setSession(newSession)
      setSessionLoading(false)
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id ?? null

  useEffect(() => {
    if (!supabase) return
    if (!userId) {
      // Logged out: forget the old profile so the next login loads it fresh.
      setProfileState({ userId: null, data: null })
      return
    }

    let active = true

    supabase
      .from('profiles')
      .select('id, full_name, role, department_id')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('Could not load profile:', error.message)
        setProfileState({ userId, data: data ?? null })
      })

    return () => {
      active = false
    }
  }, [userId])

  const profile = userId && profileState.userId === userId ? profileState.data : null
  const profileLoading = Boolean(userId) && profileState.userId !== userId

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    // Only decides what the UI shows; the database enforces the real rules.
    isManager: profile?.role === 'manager',
    loading: sessionLoading || profileLoading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
