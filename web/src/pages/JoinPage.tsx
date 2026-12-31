import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { acceptLink } from '@/api/shares'

export default function JoinPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    acceptLink(token!)
      .then(({ boardId }) => navigate(`/boards/${boardId}`, { replace: true }))
      .catch(() => setFailed(true))
  }, [token, navigate])

  return (
    <main className="status-screen">
      {failed ? (
        <section className="status-card status-card--error" role="alert">
          <div className="status-icon" aria-hidden="true">!</div>
          <div>
            <h1 className="status-title">Link unavailable</h1>
            <p className="status-description">This link couldn't be used. Ask for a new one.</p>
          </div>
        </section>
      ) : (
        <div className="status-card" role="status" aria-label="Joining">
          <span className="status-spinner" aria-hidden="true" />
          <p className="status-copy">Joining…</p>
        </div>
      )}
    </main>
  )
}