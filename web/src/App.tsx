import { useEffect, useState } from 'react'
import './App.css'
import Canvas from './components/Canvas'
import * as boardApi from './state/board'
import {
  connectBoard,
  createBoardDoc,
  useBoard,
  useConnectionState,
  useUndoState,
} from './state/board'
import type { BoardDoc, BoardLink } from './state/board'
import type { Tool } from './state/type'
import {
  createIdentity,
  loadIdentity,
  saveIdentity,
  usePublishIdentity,
  usePresence,
} from './state/presence'
import type { UserInfo } from './state/presence'
import type { WebsocketProvider } from 'y-websocket'
import Toolbar from './components/Toolbar'
import ConnectionIndicator from './components/ConnectionIndicator'
import NamePrompt from './components/NamePrompt'
import OnlineList from './components/OnlineList'

function App() {
  const [identity, setIdentity] = useState<UserInfo | null>(() => loadIdentity())

  if (!identity) {
    return (
      <NamePrompt
        onSubmit={(name) => {
          const user = createIdentity(name)
          saveIdentity(user)
          setIdentity(user)
        }}
      />
    )
  }
  return <BoardApp identity={identity} />
}

function BoardApp({ identity }: { identity: UserInfo }) {
  const [board] = useState(() => createBoardDoc())
  const [link, setLink] = useState<BoardLink | null>(null)

  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { board, boardApi })
  })

  useEffect(() => {
    let cancelled = false
    const l = connectBoard(board)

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

  }, [board])

  if (!link) return <div className="loading">Loading board…</div>
  return <Editor board={board} provider={link.provider} identity={identity} />
}

function Editor({ board, provider, identity }: { board: BoardDoc, provider: WebsocketProvider, identity: UserInfo }) {
  const [tool, setTool] = useState<Tool>('select')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const state = useBoard(board)
  const { canUndo, canRedo } = useUndoState(board)
  const connection = useConnectionState(provider)
  const awareness = provider.awareness
  usePublishIdentity(awareness, identity)
  const peers = usePresence(awareness, identity.id)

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
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span>SketchRoom</span>
        </div>
        <span className="topbar-divider" aria-hidden="true" />
        <span className="board-name">Untitled board</span>
        <span className="topbar-spacer" />
        <ConnectionIndicator state={connection}/>
        <OnlineList peers={peers} />
        <span className="workspace-label">Design workspace</span>
      </header>
      <main className="editor-main">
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

export default App
