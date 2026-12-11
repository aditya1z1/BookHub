import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authRequest } from './authRequest'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    authRequest('/api/auth/me').then(result => {
      if (active) setUser(result.user)
    }).catch(() => {
      if (active) setUser(null)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  const login = useCallback(async (credentials) => {
    const result = await authRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) })
    setUser(result.user)
    return result.user
  }, [])
  const register = useCallback(async (details) => {
    const result = await authRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(details) })
    setUser(result.user)
    return result.user
  }, [])
  const logout = useCallback(async () => {
    try { await authRequest('/api/auth/logout', { method: 'POST' }) } finally { setUser(null) }
  }, [])
  const updateUser = useCallback(updates => setUser(current => current ? { ...current, ...updates } : current), [])
  const value = useMemo(() => ({ user, loading, login, register, logout, updateUser }), [user, loading, login, register, logout, updateUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
