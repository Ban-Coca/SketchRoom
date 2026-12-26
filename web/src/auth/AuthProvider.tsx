import { useEffect, useState, type ReactNode } from 'react'
import { api, ApiError, refreshCsrf, setUnauthorizedHandler } from '@/api/client'
import { AuthContext, type AuthState, type User } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    setUnauthorizedHandler(() => setState({ status: 'signed-out' }))
    refreshCsrf()
      .then(() => api<User>('/api/me'))
      .then((user) => { if (!cancelled) setState({ status: 'signed-in', user }) })
      .catch((err) => {
        if (cancelled) return
        const signedOut = err instanceof ApiError && err.status === 401
        setState({ status: signedOut ? 'signed-out' : 'offline' })
      })
    return () => { cancelled = true }
  }, [])

  async function signIn(path: string, body: unknown) {
    await refreshCsrf()
    const user = await api<User>(path, { method: 'POST', body })
    await refreshCsrf()
    setState({ status: 'signed-in', user })
  }

  const auth = {
    state,
    login: (email: string, password: string) => signIn('/api/auth/login', { email, password }),
    signup: (email: string, displayName: string, password: string) =>
      signIn('/api/auth/signup', { email, displayName, password }),
    logout: async () => {
      await api('/api/auth/logout', { method: 'POST' })
      await refreshCsrf()
      setState({ status: 'signed-out' })
    },
  }

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}