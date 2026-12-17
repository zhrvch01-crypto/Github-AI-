import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Loads all departments, sorted by name. Works before login too:
// departments are readable by everyone (see the signup_department migration).
export function useDepartments() {
  const [state, setState] = useState(() =>
    supabase
      ? { departments: [], loading: true, error: '' }
      : { departments: [], loading: false, error: 'Supabase is not configured.' },
  )

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (!active) return
        setState({
          departments: data ?? [],
          loading: false,
          error: error ? `Could not load departments: ${error.message}` : '',
        })
      })
    return () => {
      active = false
    }
  }, [])

  return state
}
