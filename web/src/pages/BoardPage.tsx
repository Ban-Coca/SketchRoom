import { useParams, Link } from "react-router"
import { useEffect, useState } from "react"
import { useIdentity } from "@/auth/useIdentity"
import {getBoard, type Board } from "@/api/boards"
import { ApiError } from "@/api/client"
import { BoardApp } from "./EditorPage"

export default function BoardPage() {
  const { boardId = '' } = useParams()
  return <BoardLoader key={boardId} boardId={boardId} />
}

function BoardLoader({ boardId }: { boardId: string }) {
  const identity = useIdentity()
  const [result, setResult] = useState<Board | 'loading' | 'missing' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    getBoard(boardId)
      .then((b) => { if (!cancelled) setResult(b) })
      .catch((err) => {
        const missing = err instanceof ApiError && [400, 403, 404].includes(err.status)
        if (!cancelled) setResult(missing ? 'missing' : 'error')
      })
    return () => { cancelled = true }
  }, [boardId])

  if (result === 'loading') return <p>Loading…</p>
  if (result === 'missing') return <p>Board not found, or you don't have access. <Link to="/">Back</Link></p>
  if (result === 'error') return <p>Couldn't open the board. <Link to="/">Back</Link></p>
  if (!identity) return null
  return <BoardApp identity={identity} boardId={result.id} title={result.title} />
}