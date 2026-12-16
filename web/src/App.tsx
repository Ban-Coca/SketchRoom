import { useState, useEffect } from 'react'
import './App.css'
import Canvas from './components/Canvas'
import type { Tool } from './state/type'
import Toolbar from './components/Toolbar'
import { useHistory } from './state/hooks/useHistory'
import type { BoardState } from './state/type'
import { createBoardDoc } from './state/board/boardDoc'
import { useBoard } from './state/board'
import * as boardApi from './state/board'

const emptyBoard: BoardState = { shapes: {}, order: [] }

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
  const history = useHistory(emptyBoard)
  const state = useBoard(board)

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
          onUndo={history.undo}
          onRedo={history.redo}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
        />
        <section className="canvas-panel" aria-label="Drawing canvas">
          <Canvas
            board={board}
            tool={tool}
            onToolChange={handleToolChange}
            selectedId={selectedId}
            onSelectedIdChange={setSelectedId}
            state={state}
            undo={history.undo}
            redo={history.redo}
          />
          <div className="canvas-hint">Scroll to zoom <span aria-hidden="true">·</span> Drag to pan</div>
        </section>
      </main>
    </div>
  )
}

export default App
