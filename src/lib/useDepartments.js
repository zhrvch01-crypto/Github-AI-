import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Loads all departments (readable by every logged-in user), sorted by name.
export function useDepartments() {
  const [state, setState] = useState({ departments: [], loading: true, error: '' })

  useEffect(() => {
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
