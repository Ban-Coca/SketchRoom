import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { ApiError } from '@/api/client'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { state, login, signup } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isSignup = mode === 'signup'

  if (state.status === 'signed-in') {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? '/'} replace />
  }

  return (
    <form
      className="mx-auto mt-24 flex w-80 flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const email = String(data.get('email'))
        const password = String(data.get('password'))
        setError('')
        setBusy(true)
        try {
          if (isSignup) await signup(email, String(data.get('displayName')), password)
          else await login(email, password)
        } catch (err) {
          setError(err instanceof ApiError ? err.message : "Can't reach the server")
        } finally {
          setBusy(false)
        }
      }}
    >
      <h1 className="text-xl font-semibold">{isSignup ? 'Create an account' : 'Log in'}</h1>
      <Label htmlFor="email">Email</Label>
      <Input id="email" name="email" type="email" autoComplete="email" required />
      {isSignup && (
        <>
          <Label htmlFor="displayName">Display name</Label>
          <Input id="displayName" name="displayName" maxLength={24} required />
        </>
      )}
      <Label htmlFor="password">Password</Label>
      <Input id="password" name="password" type="password" required
             minLength={isSignup ? 8 : undefined} maxLength={72}
             autoComplete={isSignup ? 'new-password' : 'current-password'} />
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <Button type="submit" disabled={busy}>{isSignup ? 'Sign up' : 'Log in'}</Button>
      <Link to={isSignup ? '/login' : '/signup'} className="text-sm underline">
        {isSignup ? 'I already have an account' : 'Create an account'}
      </Link>
    </form>
  )
}