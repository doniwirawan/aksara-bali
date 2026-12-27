import { createContext, useContext, useEffect, useState } from 'react'
import { apiFetch, postJson } from '../utils/api'
import { responseError } from '../utils/errors'

const AuthContext = createContext({})

// Every call resolves to { data, error } and never throws, so pages only have
// to look at `error`.
async function call(action, body = {}) {
  const res = await postJson(`/api/auth/${action}`, body).catch(() => null)
  const data = res?.ok ? await res.json().catch(() => null) : null
  // The account pages are in Indonesian.
  return data ? { data, error: null } : { data: null, error: { message: await responseError(res, 'id') } }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then(res => (res.ok ? res.json() : { user: null }))
      .then(({ user }) => setUser(user))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const signIn = async (email, password) => {
    const result = await call('login', { email, password })
    if (result.data) setUser(result.data.user)
    return result
  }

  const signOut = async () => {
    const result = await call('logout')
    if (!result.error) setUser(null)
    return result
  }

  const signUp = (email, password, profile = {}) => call('register', { ...profile, email, password })

  // Mails a link that returns to /auth/reset-password
  const resetPassword = (email) => call('forgot', { email })

  // Sets a new password using the token from that link
  const updatePassword = (password, token) => call('reset', { password, token })

  // Drives UI affordances only; every admin route checks the session itself.
  const isAdmin = user?.admin === true
  const isReviewer = isAdmin || user?.maintainer === true

  return (
    <AuthContext.Provider value={{ user, setUser, loading, signIn, signUp, signOut, resetPassword, updatePassword, isAdmin, isReviewer }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
