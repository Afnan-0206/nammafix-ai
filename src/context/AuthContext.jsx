import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'
const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const restore = useCallback(async () => {
    try {
      const result = await api('/auth/me')
      setUser({ ...result.user, id: result.user._id })
    } catch {
      try {
        const result = await api('/auth/refresh', { method: 'POST' })
        setUser({ ...result.user, id: result.user._id })
      } catch {
        setUser(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    restore()
  }, [restore])
  const login = async (email, password) => {
    const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    setUser({ ...result.user, id: result.user._id })
    return result.user
  }
  const register = async (data) => {
    const result = await api('/auth/register', { method: 'POST', body: JSON.stringify(data) })
    setUser({ ...result.user, id: result.user._id })
    return result.user
  }
  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' })
    } finally {
      setUser(null)
    }
  }
  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh: restore }}>
      {children}
    </AuthContext.Provider>
  )
}
export const useAuth = () => useContext(AuthContext)
