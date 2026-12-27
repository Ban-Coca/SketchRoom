import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import '../App.css'
import Canvas from '../components/Canvas'
import * as boardApi from '../state/board'
import {
  connectBoard,
  createBoardDoc,
  useBoard,
  useConnectionState,
  useUndoState,
} from '../state/board'
import type { BoardDoc, BoardLink } from '../state/board'
import type { Tool } from '../state/type'
import {
  usePublishIdentity,
  usePresence,
} from '../state/presence'
import type { UserInfo } from '../state/presence'
import type { WebsocketProvider } from 'y-websocket'
import Toolbar from '../components/Toolbar'
import ConnectionIndicator from '../components/ConnectionIndicator'
import OnlineList from '../components/OnlineList'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/button'

type SidebarNavItem = {
  label: string
  href: string
  icon: ReactNode
}

const sidebarNavItems: SidebarNavItem[] = [
  {
    label: 'Board',
    href: '/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
]

type BoardAppProps = {
  identity: UserInfo
  boardId: string
  title: string
}

type EditorProps = {
  board: BoardDoc
  provider: WebsocketProvider
  identity: UserInfo
  title: string
}

export function BoardApp({ identity, boardId, title }: BoardAppProps) {
  const [board] = useState(() => createBoardDoc())
  const [link, setLink] = useState<BoardLink | null>(null)

  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { board, boardApi })
  })

  useEffect(() => {
    let cancelled = false
    const l = connectBoard(board, boardId, identity.id)

    Promise.race([
      l.persistence.whenSynced,
      new Promise((resolve) => setTimeout(resolve, 3000))
    ]).then(() => {
      if(!cancelled) setLink(l)
    })

    return () => {
      cancelled = true
      l.destroy()
      setLink(null)
    }

  }, [board, identity, boardId])

  if (!link) return <div className="loading">Loading board…</div>
  return <Editor board={board} provider={link.provider} identity={identity} title={title} />
}

function Editor({ board, provider, identity, title }: EditorProps) {
  const { logout } = useAuth()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('sketchroom-sidebar-collapsed') === 'true',
  )
  const [tool, setTool] = useState<Tool>('select')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const state = useBoard(board)
  const { canUndo, canRedo } = useUndoState(board)
  const connection = useConnectionState(provider)
  const awareness = provider.awareness
  usePublishIdentity(awareness, identity)
  const peers = usePresence(awareness, identity.id)

  useEffect(() => {
    localStorage.setItem('sketchroom-sidebar-collapsed', String(sidebarCollapsed))
  }, [sidebarCollapsed])

  useEffect(() => {
    // Remote board updates can invalidate this local selection.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (selectedId && !state.shapes[selectedId]) setSelectedId(null)
  }, [state, selectedId])

  function handleToolChange(nextTool: Tool) {
    setTool(nextTool)
    if (nextTool !== 'select') setSelectedId(null)
  }

  return (
    <div className="editor-shell">
      <header className="topbar">
        <span className="board-name">{title}</span>
        <span className="topbar-spacer" />
        <ConnectionIndicator state={connection}/>
        <OnlineList peers={peers} />
        <span className="workspace-label">Design workspace</span>
      </header>
      <main className="editor-main">
        <aside
          className={`editor-sidebar${sidebarCollapsed ? ' is-collapsed' : ''}`}
          aria-label="Workspace sidebar"
        >
          <div className="sidebar-heading">
            {!sidebarCollapsed && (
              <div className="brand">
                <span className="brand-mark" aria-hidden="true" />
                <span>SketchRoom</span>
              </div>
            )}
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!sidebarCollapsed}
              aria-controls="editor-sidebar-navigation"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                {sidebarCollapsed
                  ? <path d="m9 5 7 7-7 7" />
                  : <path d="m15 5-7 7 7 7" />}
              </svg>
            </button>
          </div>
          <nav id="editor-sidebar-navigation" className="sidebar-navigation" aria-label="Workspace navigation">
            {sidebarNavItems.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                className={`sidebar-nav-item${item.href === '/' ? ' is-current' : ''}`}
                aria-label={item.label}
                aria-current={item.href === '/' ? 'page' : undefined}
                title={item.label}
              >
                {item.icon}
                <span className="sidebar-label">{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">
            <Button
              variant="ghost"
              size="sm"
              className="sidebar-logout"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
              </svg>
              <span className="sidebar-label">Log out</span>
            </Button>
          </div>
        </aside>
        <Toolbar
          tool={tool}
          onToolChange={handleToolChange}
          onUndo={() => board.undoManager.undo()}
          onRedo={() => board.undoManager.redo()}
          canUndo={canUndo}
          canRedo={canRedo}
        />
        <section className="canvas-panel" aria-label="Drawing canvas">
          <Canvas
            board={board}
            tool={tool}
            onToolChange={handleToolChange}
            selectedId={selectedId}
            onSelectedIdChange={setSelectedId}
            state={state}
            undo={() => board.undoManager.undo()}
            redo={() => board.undoManager.redo()}
            awareness={awareness}
          />
          <div className="canvas-hint">Scroll to zoom <span aria-hidden="true">·</span> Drag to pan</div>
        </section>
      </main>
    </div>
  )
}
