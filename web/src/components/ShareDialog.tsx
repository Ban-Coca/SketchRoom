import { useState } from 'react'
import { IconShare3 } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { createLink, listLinks, revokeLink, type LinkRole, type ShareLink } from '@/api/shares'

export function ShareDialog({ boardId }: { boardId: string }) {
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState<LinkRole>('VIEWER')
  const [links, setLinks] = useState<ShareLink[]>([])
  const [error, setError] = useState('')

  const run = (task: Promise<unknown>) => {
    setError('')
    task.catch(() => setError('Something went wrong. Try again.'))
  }
  const refresh = () => listLinks(boardId).then(setLinks)

  return (
    <>
      <Button
        type="button"
        size="icon"
        aria-label="Share board"
        title="Share board"
        className="size-9 rounded-lg border border-[#343743] bg-[#171922]/70 text-[#c4c7d1] hover:border-[#51416f] hover:bg-[#303342] hover:text-[#eee7ff] focus-visible:ring-[#b69aff]/50"
        onClick={() => { setOpen(true); run(refresh()) }}
      >
        <IconShare3 size={18} stroke={1.8} aria-hidden="true" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border border-[#343743] bg-[#1d202a] text-[#e7e9f0]">
          <DialogHeader>
            <DialogTitle className="text-[#f5f6fa]">Share board</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              aria-label="Link role"
              className="h-10 rounded-xl border border-[#343743] bg-[#171922] px-3 text-sm text-[#e7e9f0] focus-visible:border-[#b69aff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b69aff]/30"
              value={role}
              onChange={(e) => setRole(e.target.value as LinkRole)}
            >
              <option value="VIEWER">Viewer</option>
              <option value="EDITOR">Editor</option>
            </select>
            <Button
              className="h-10 rounded-xl bg-[#58427f] text-[#eee7ff] hover:bg-[#68519a] focus-visible:ring-[#b69aff]/50"
              onClick={() => run(createLink(boardId, role).then(refresh))}
            >
              Create link
            </Button>
          </div>
          {links.length > 0 && (
            <ul className="flex flex-col gap-2">
              {links.map((link) => (
                <li
                  key={link.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#343743] bg-[#171922]/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-sm text-[#c4c7d1]">
                    {link.role}, expires {new Date(link.expiresAt).toLocaleDateString()}
                  </span>
                  <span className="flex gap-2">
                    <Button
                      variant="outline"
                      className="rounded-lg border-[#343743] bg-[#1d202a] text-[#c4c7d1] hover:border-[#51416f] hover:bg-[#303342] hover:text-[#eef0f7]"
                      onClick={() =>
                        run(navigator.clipboard.writeText(`${location.origin}/join/${link.token}`))
                      }
                    >
                      Copy
                    </Button>
                    <Button
                      variant="outline"
                      className="rounded-lg border-transparent bg-transparent text-[#a6aaba] hover:border-[#713d48] hover:bg-[#3a292e] hover:text-[#f0b0b4]"
                      onClick={() => run(revokeLink(boardId, link.id).then(refresh))}
                    >
                      Revoke
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#713d48] bg-[#3a292e] px-3 py-2 text-sm text-[#f0b0b4]"
            >
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}