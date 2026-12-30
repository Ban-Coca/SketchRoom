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

  if (result === 'loading') {
    return (
      <main className="flex min-h-full items-center justify-center bg-[#171922] px-4 py-10 text-[#e7e9f0]">
        <p role="status" className="rounded-2xl border border-[#343743] bg-[#1d202a] px-5 py-4 text-sm text-[#9da2b2]">
          Loading board…
        </p>
      </main>
    )
  }
  if (result === 'missing' || result === 'error') {
    return (
      <main className="flex min-h-full items-center justify-center bg-[#171922] px-4 py-10 text-[#e7e9f0]">
        <section className="w-full max-w-md rounded-2xl border border-[#343743] bg-[#1d202a] p-6 shadow-[0_16px_48px_rgb(0_0_0_/_0.3)]">
          <h1 className="text-lg font-semibold tracking-tight text-[#f5f6fa]">
            {result === 'missing' ? 'Board unavailable' : "Couldn't open the board"}
          </h1>
          <p className="mt-2 text-sm leading-5 text-[#9da2b2]">
            {result === 'missing'
              ? "Board not found, or you don't have access."
              : "Something went wrong while opening this board."}
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex text-sm font-medium text-[#c7b4ff] underline-offset-4 hover:text-[#eee7ff] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b69aff]"
          >
            Back to your boards
          </Link>
        </section>
      </main>
    )
  }
  if (!identity) return null
  return <BoardApp key={`${result.id}:${result.role}`} identity={identity} boardId={result.id} title={result.title} role={result.role} />
}
