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
  const returnToFromState = (location.state as { from?: string } | null)?.from
  const returnTo = new URLSearchParams(location.search).get('returnTo') ?? returnToFromState

  if (state.status === 'signed-in') {
    const destination = returnTo?.startsWith('/')
      && !returnTo.startsWith('//')
      && !returnTo.includes('\\')
      ? returnTo
      : '/'
    return <Navigate to={destination} replace />
  }

  const linkSearch = new URLSearchParams(location.search)
  if (returnToFromState) linkSearch.set('returnTo', returnToFromState)
  const linkQuery = linkSearch.toString()

  return (
    <main className="flex min-h-full items-center justify-center overflow-y-auto bg-[#171922] px-4 py-10 text-[#e7e9f0]">
      <form
        className="mx-auto flex w-full max-w-105 flex-col gap-6 rounded-2xl border border-[#343743] bg-[#1d202a] p-6 shadow-[0_16px_48px_rgb(0_0_0/0.3)] sm:p-8"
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
        <header className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#f5f6fa]">
            <svg className="size-6 text-[#b69aff]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m6 5 7-2 6 4-2 8-7 5-6-5 2-10Z" stroke="currentColor" strokeWidth="1.5" />
              <path d="m6 5 4 6 7 4M10 11l9-4" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span>SketchRoom</span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#f5f6fa]">
              {isSignup ? 'Create an account' : 'Log in'}
            </h1>
            <p className="text-sm leading-5 text-[#9da2b2]">
              {isSignup ? 'Set up your account to start creating together.' : 'Welcome back to your design workspace.'}
            </p>
          </div>
        </header>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email" className="text-[#c4c7d1]">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="border-[#343743] bg-[#171922] text-[#e7e9f0] placeholder:text-[#777d8e] focus-visible:border-[#b69aff] focus-visible:ring-[#b69aff]/30"
            />
          </div>
          {isSignup && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="displayName" className="text-[#c4c7d1]">Display name</Label>
              <Input
                id="displayName"
                name="displayName"
                maxLength={24}
                required
                className="border-[#343743] bg-[#171922] text-[#e7e9f0] placeholder:text-[#777d8e] focus-visible:border-[#b69aff] focus-visible:ring-[#b69aff]/30"
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="password" className="text-[#c4c7d1]">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={isSignup ? 8 : undefined}
              maxLength={72}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              className="border-[#343743] bg-[#171922] text-[#e7e9f0] placeholder:text-[#777d8e] focus-visible:border-[#b69aff] focus-visible:ring-[#b69aff]/30"
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-[#713d48] bg-[#3a292e] px-3 py-2 text-sm text-[#f0b0b4]">
            {error}
          </p>
        )}
        <Button
          type="submit"
          disabled={busy}
          className="h-10 rounded-xl bg-[#58427f] text-[#eee7ff] hover:bg-[#68519a] focus-visible:ring-[#b69aff]/50"
        >
          {isSignup ? 'Sign up' : 'Log in'}
        </Button>
        <Link
          to={`${isSignup ? '/login' : '/signup'}${linkQuery ? `?${linkQuery}` : ''}`}
          className="text-center text-sm text-[#c7b4ff] underline-offset-4 hover:text-[#eee7ff] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b69aff]"
          state={location.state}
        >
          {isSignup ? 'I already have an account' : 'Create an account'}
        </Link>
      </form>
    </main>
  )
}