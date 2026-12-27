import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { clearDocument } from 'y-indexeddb'
import { createBoard, deleteBoard, listBoards, renameBoard, type Board } from '@/api/boards'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { storageName } from '@/state/board'

type Modal = { kind: 'create' } | { kind: 'rename' | 'delete'; board: Board }

export default function BoardListPage() {
  const { state, logout } = useAuth()
  const navigate = useNavigate()
  const [boards, setBoards] = useState<Board[] | null>(null)
  const [modal, setModal] = useState<Modal | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    listBoards()
      .then((b) => { if (!cancelled) setBoards(b) })
      .catch(() => { if (!cancelled) setError("Couldn't load your boards") })
    return () => { cancelled = true }
  }, [])

  async function submit(title: string) {
    if (!modal || state.status !== 'signed-in') return
    setError('')
    try {
      if (modal.kind === 'create') {
        const created = await createBoard(title)
        navigate(`/boards/${created.id}`)
      } else if (modal.kind === 'rename') {
        const updated = await renameBoard(modal.board.id, title)
        setBoards((list) => list?.map((b) => (b.id === updated.id ? updated : b)) ?? null)
      } else {
        const { id } = modal.board
        await deleteBoard(id)
        await clearDocument(storageName(state.user.id, id))
        setBoards((list) => list?.filter((b) => b.id !== id) ?? null)
      }
      setModal(null)
    } catch {
      setError('That didn\'t work. Try again.')
    }
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="mb-4 flex items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">Your boards</h1>
        <Button onClick={() => setModal({ kind: 'create' })}>New board</Button>
        <Button variant="outline" onClick={() => void logout()}>Log out</Button>
      </header>

      {error && <p role="alert" className="text-red-500">{error}</p>}
      {!boards && !error && <p>Loading…</p>}
      {boards?.length === 0 && <p>No boards yet. Create one.</p>}

      <ul className="grid gap-3 sm:grid-cols-2">
        {boards?.map((b) => (
          <li key={b.id} className="rounded-lg border p-4">
            <Link to={`/boards/${b.id}`} className="font-medium underline">{b.title}</Link>
            <p className="text-sm opacity-70">
              {b.role.toLowerCase()} · {new Date(b.updatedAt).toLocaleDateString()}
            </p>
            {b.role === 'OWNER' && (
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setModal({ kind: 'rename', board: b })}>Rename</Button>
                <Button size="sm" variant="outline" onClick={() => setModal({ kind: 'delete', board: b })}>Delete</Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {modal && (
        <Dialog open onOpenChange={(open) => { if (!open) setModal(null) }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {modal.kind === 'create' ? 'New board'
                  : modal.kind === 'rename' ? 'Rename board'
                  : `Delete "${modal.board.title}"?`}
              </DialogTitle>
            </DialogHeader>
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const title = String(new FormData(e.currentTarget).get('title') ?? '').trim()
                if (modal.kind === 'delete' || title) void submit(title)
              }}
            >
              {modal.kind !== 'delete' && (
                <Input name="title" aria-label="Board title" maxLength={100} required autoFocus
                       defaultValue={modal.kind === 'rename' ? modal.board.title : ''} />
              )}
              <Button type="submit">{modal.kind === 'delete' ? 'Delete' : 'Save'}</Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </main>
  )
}