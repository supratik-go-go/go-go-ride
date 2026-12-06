import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { SESSION_EXPIRED_EVENT } from '../api/client'
import { authService } from '../services/authService'
import { isAdminRole } from '../utils/format'

const AuthContext = createContext(null)

// The signed-in user, kept on the phone so the app opens signed in even before (or without) the
// server answering. Only a sign-in the server rejects ends the session (api/client.js clears the
// tokens then); no internet, or the server waking up after a quiet night, keeps it. Before v1.14
// any failed check showed people as signed out the next morning.
const USER_KEY = 'gogo.user'
const RETRY_MS = [3000, 6000, 12000, 30000, 60000]

function cachedUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}
function keepUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch {
    /* storage unavailable: the app just checks with the server each time */
  }
}

/**
 * const { user, ready, isAuthenticated, isAdmin, login, loginWithOtp, register, logout, refreshUser, setUser } = useAuth()
 *
 * On start-up, if tokens exist, the user kept on the phone shows at once and GET /auth/me refreshes
 * it (the API client renews an expired access token transparently). `ready` is false until there is
 * a user to show or the check has answered - route guards wait for it.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (authService.hasSession() ? cachedUser() : null))
  const [ready, setReady] = useState(() => !authService.hasSession() || Boolean(cachedUser()))

  useEffect(() => {
    if (!authService.hasSession()) return undefined
    let alive = true
    let timer = null
    let tries = 0
    const check = () =>
      authService.me().then(
        (me) => {
          if (!alive) return
          setUser(me)
          setReady(true)
        },
        () => {
          if (!alive) return
          if (!authService.hasSession()) {
            // The server rejected the sign-in itself: the session is really over.
            setUser(null)
            setReady(true)
            return
          }
          // No internet or the server is waking: stay signed in and ask again a little later.
          setReady(true)
          timer = setTimeout(check, RETRY_MS[Math.min(tries++, RETRY_MS.length - 1)])
        },
      )
    check()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])

  // Every change to the signed-in user is kept on the phone (and removed on sign-out).
  useEffect(() => {
    if (ready) keepUser(user)
  }, [user, ready])

  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [])

  const login = useCallback(async (phone, password) => {
    const data = await authService.login(phone, password)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (body) => {
    const data = await authService.register(body)
    setUser(data.user)
    return data.user
  }, [])

  /** Returns { user, isNewUser }. */
  const loginWithOtp = useCallback(async (body) => {
    const data = await authService.verifyOtp(body)
    setUser(data.user)
    return data
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const me = await authService.me()
    setUser(me)
    return me
  }, [])

  const value = useMemo(
    () => ({
      user,
      ready,
      isAuthenticated: Boolean(user),
      isAdmin: isAdminRole(user?.role),
      isSuperAdmin: user?.role === 'SUPER_ADMIN',
      isOwner: user?.role === 'BUS_OWNER' || isAdminRole(user?.role),
      isDriver: user?.role === 'DRIVER',
      login,
      register,
      loginWithOtp,
      logout,
      refreshUser,
      setUser,
    }),
    [user, ready, login, register, loginWithOtp, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
