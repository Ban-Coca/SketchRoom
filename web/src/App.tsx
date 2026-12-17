import { useState, useEffect } from 'react'
import './App.css'
import Canvas from './components/Canvas'
import type { Tool } from './state/type'
import Toolbar from './components/Toolbar'
import { createBoardDoc } from './state/board/boardDoc'
import { useBoard } from './state/board'
import { useUndoState } from './state/board'
import * as boardApi from './state/board'

function App() {
  const [board] = useState(() => createBoardDoc())
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { board, boardApi })
  })

  return <Editor board={board} />
}

function Editor({ board }: { board: ReturnType<typeof createBoardDoc> }) {
  const [tool, setTool] = useState<Tool>('select')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const state = useBoard(board)
  const { canUndo, canRedo } = useUndoState(board)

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
          />
          <div className="canvas-hint">Scroll to zoom <span aria-hidden="true">·</span> Drag to pan</div>
        </section>
      </main>
    </div>
  )
}

export default App
