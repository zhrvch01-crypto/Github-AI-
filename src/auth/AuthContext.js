import { createContext } from 'react'

// { session, user, profile, isManager, loading } — provided by AuthProvider
export const AuthContext = createContext(null)
