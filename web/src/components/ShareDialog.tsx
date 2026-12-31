import { useState } from 'react'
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
      <Button onClick={() => { setOpen(true); run(refresh()) }}>Share</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Share board</DialogTitle></DialogHeader>
          <div className="flex gap-2">
            <select className="rounded border px-2" value={role}
              onChange={(e) => setRole(e.target.value as LinkRole)}>
              <option value="VIEWER">Viewer</option>
              <option value="EDITOR">Editor</option>
            </select>
            <Button onClick={() => run(createLink(boardId, role).then(refresh))}>Create link</Button>
          </div>
          {links.map((link) => (
            <div key={link.id} className="flex items-center justify-between gap-2 text-sm">
              <span>{link.role}, expires {new Date(link.expiresAt).toLocaleDateString()}</span>
              <span className="flex gap-2">
                <Button variant="outline" onClick={() =>
                  run(navigator.clipboard.writeText(`${location.origin}/join/${link.token}`))}>
                  Copy
                </Button>
                <Button variant="outline" onClick={() => run(revokeLink(boardId, link.id).then(refresh))}>
                  Revoke
                </Button>
              </span>
            </div>
          ))}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </DialogContent>
      </Dialog>
    </>
  )
}