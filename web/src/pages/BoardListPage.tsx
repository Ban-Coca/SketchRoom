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
    <main className="min-h-full overflow-y-auto bg-[#171922] px-4 py-10 text-[#e7e9f0]">
      <div className="mx-auto max-w-3xl sm:px-2">
        <header className="mb-6 flex flex-wrap items-center gap-3 border-b border-[#343743] pb-5">
          <div className="mr-auto">
            <p className="mb-1 text-sm font-medium text-[#b69aff]">SketchRoom</p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#f5f6fa]">Your boards</h1>
          </div>
          <Button
            className="h-10 rounded-xl bg-[#58427f] text-[#eee7ff] hover:bg-[#68519a] focus-visible:ring-[#b69aff]/50"
            onClick={() => setModal({ kind: 'create' })}
          >
            New board
          </Button>
          <Button
            variant="outline"
            className="h-10 rounded-xl border-[#343743] bg-[#1d202a] text-[#c4c7d1] hover:border-[#51416f] hover:bg-[#303342] hover:text-[#eef0f7]"
            onClick={() => void logout()}
          >
            Log out
          </Button>
        </header>

        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-[#713d48] bg-[#3a292e] px-3 py-2 text-sm text-[#f0b0b4]">
            {error}
          </p>
        )}
        {!boards && !error && (
          <div className="flex min-h-24 items-center justify-center rounded-2xl border border-[#343743] bg-[#1d202a]" role="status" aria-label="Loading boards">
            <span className="status-spinner" aria-hidden="true" />
            <p className="ml-3 text-sm text-[#9da2b2]">Loading…</p>
          </div>
        )}
        {boards?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[#414452] bg-[#1d202a] px-5 py-8 text-center text-sm text-[#9da2b2]">
            No boards yet. Create one to get started.
          </p>
        )}

        <ul className="grid gap-3 sm:grid-cols-2">
          {boards?.map((b) => {
            const updatedAt = new Date(b.updatedAt)
            return (
              <li
                key={b.id}
                className="group overflow-hidden rounded-2xl border border-[#343743] bg-[#1d202a] shadow-[0_8px_24px_rgb(0_0_0_/_0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#68519a] hover:shadow-[0_16px_36px_rgb(0_0_0_/_0.24)]"
              >
                <div
                  aria-hidden="true"
                  className="relative h-32 overflow-hidden border-b border-[#343743] bg-[radial-gradient(ellipse_at_18%_0%,_#58427f_0%,_transparent_56%),linear-gradient(135deg,_#292338,_#171922_75%)]"
                >
                  <div className="absolute inset-0 opacity-[0.14] [background-image:linear-gradient(#c7b4ff_1px,transparent_1px),linear-gradient(90deg,#c7b4ff_1px,transparent_1px)] [background-size:22px_22px]" />
                  <svg className="absolute inset-0 size-full" viewBox="0 0 360 128" fill="none">
                    <rect x="44" y="26" width="108" height="76" rx="10" fill="#211D2D" fillOpacity=".72" stroke="#B69AFF" strokeOpacity=".5" />
                    <path d="M61 48h43M61 59h73M61 70h56" stroke="#C7B4FF" strokeOpacity=".56" strokeWidth="3" strokeLinecap="round" />
                    <rect x="181" y="39" width="70" height="54" rx="9" fill="#58427F" fillOpacity=".5" stroke="#C7B4FF" strokeOpacity=".48" />
                    <circle cx="216" cy="65" r="11" fill="#B69AFF" fillOpacity=".78" />
                    <path d="m251 65 25 0" stroke="#C7B4FF" strokeOpacity=".54" strokeWidth="2" strokeDasharray="4 5" />
                    <rect x="277" y="49" width="42" height="32" rx="7" fill="#292338" stroke="#C7B4FF" strokeOpacity=".4" />
                  </svg>
                  <span className="absolute bottom-3 left-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d7cbf4]/75">
                    SketchRoom workspace
                  </span>
                  <span className={`absolute right-3 top-3 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] backdrop-blur-sm ${
                    b.role === 'OWNER'
                      ? 'border-[#b69aff]/30 bg-[#211d2d]/80 text-[#d7cbf4]'
                      : 'border-[#8e99b8]/25 bg-[#1d202a]/80 text-[#c4c7d1]'
                  }`}>
                    {b.role.toLowerCase()}
                  </span>
                </div>

                <div className="p-5">
                  <Link
                    to={`/boards/${b.id}`}
                    className="group/title inline-flex max-w-full items-center gap-2 rounded-sm text-base font-semibold tracking-tight text-[#f5f6fa] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b69aff]"
                  >
                    <span className="truncate">{b.title}</span>
                    <svg
                      className="size-4 shrink-0 text-[#777d8e] transition-all group-hover/title:translate-x-0.5 group-hover/title:text-[#c7b4ff]"
                      viewBox="0 0 20 20"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                  <p className="mt-2 flex items-center gap-2 text-xs text-[#9da2b2]">
                    <svg className="size-3.5 text-[#777d8e]" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <circle cx="8" cy="8" r="5.75" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M8 4.5V8l2.25 1.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    <time dateTime={b.updatedAt}>
                      Updated {updatedAt.toLocaleDateString()}
                    </time>
                  </p>

                  {b.role === 'OWNER' && (
                    <div className="mt-5 flex items-center gap-2 border-t border-[#343743] pt-4">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg border-[#343743] bg-[#171922]/70 text-[#c4c7d1] hover:border-[#51416f] hover:bg-[#303342] hover:text-[#eef0f7]"
                        onClick={() => setModal({ kind: 'rename', board: b })}
                      >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="m9.75 3.25 3 3M3 13l3.25-.75 7.5-7.5a1.06 1.06 0 0 0-1.5-1.5l-7.5 7.5L4 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Rename
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg border-transparent bg-transparent text-[#a6aaba] hover:border-[#713d48] hover:bg-[#3a292e] hover:text-[#f0b0b4]"
                        onClick={() => setModal({ kind: 'delete', board: b })}
                      >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3.5 4.5h9m-8 0 .5 8h5l.5-8M6 4.5V3h4v1.5m-3 2v4m2-4v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {modal && (
        <Dialog open onOpenChange={(open) => { if (!open) setModal(null) }}>
          <DialogContent className="border border-[#343743] bg-[#1d202a] text-[#e7e9f0]">
            <DialogHeader>
              <DialogTitle className="text-[#f5f6fa]">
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
                <Input
                  name="title"
                  aria-label="Board title"
                  maxLength={100}
                  required
                  autoFocus
                  defaultValue={modal.kind === 'rename' ? modal.board.title : ''}
                  className="rounded-xl border-[#343743] bg-[#171922] text-[#e7e9f0] placeholder:text-[#777d8e] focus-visible:border-[#b69aff] focus-visible:ring-[#b69aff]/30"
                />
              )}
              <Button
                type="submit"
                className={modal.kind === 'delete'
                  ? 'h-10 rounded-xl bg-[#713d48] text-[#fff0f1] hover:bg-[#854b57] focus-visible:ring-[#d98a91]/50'
                  : 'h-10 rounded-xl bg-[#58427f] text-[#eee7ff] hover:bg-[#68519a] focus-visible:ring-[#b69aff]/50'}
              >
                {modal.kind === 'delete' ? 'Delete' : 'Save'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </main>
  )
}