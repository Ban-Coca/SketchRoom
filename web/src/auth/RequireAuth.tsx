import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'

export default function RequireAuth() {
  const { state } = useAuth()
  const location = useLocation()

  if (state.status === 'loading') return <div>Loading…</div>
  if (state.status === 'offline') {
    return <div>Can't reach the server. <button onClick={() => window.location.reload()}>Retry</button></div>
  }
  if (state.status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}