import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'
import { Button } from '@/components/ui/button'

export default function RequireAuth() {
  const { state } = useAuth()
  const location = useLocation()

  if (state.status === 'loading') {
    return (
      <main className="status-screen" role="status" aria-label="Loading">
        <div className="status-card">
          <span className="status-spinner" aria-hidden="true" />
          <p className="status-copy">Loading…</p>
        </div>
      </main>
    )
  }
  if (state.status === 'offline') {
    return (
      <main className="status-screen">
        <section className="status-card status-card--error" role="alert">
          <div className="status-icon" aria-hidden="true">!</div>
          <div>
            <h1 className="status-title">Can't reach the server</h1>
            <p className="status-description">Check your connection and try again.</p>
          </div>
          <Button
            className="mt-1 h-10 rounded-xl bg-[#58427f] text-[#eee7ff] hover:bg-[#68519a] focus-visible:ring-[#b69aff]/50"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
        </section>
      </main>
    )
  }
  if (state.status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}