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

  return <p className="p-6">{failed ? "This link couldn't be used. Ask for a new one." : 'Joining…'}</p>
}