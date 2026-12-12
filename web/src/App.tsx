import { useEffect, useState } from 'react'
import './App.css'
import Canvas from './components/Canvas'
import type { Tool } from './state/type'
import Toolbar from './components/Toolbar'
import { useHistory } from './state/hooks/useHistory'
import type { BoardState } from './state/type'
import { loadBoard } from './state/storage'

const emptyBoard: BoardState = { shapes: {}, order: [] }

function App() {
  const [initial, setInitial] = useState<BoardState | null>(null)

  useEffect(() => {
    let cancelled = false
    loadBoard().then((saved) => {
      if (!cancelled) setInitial(saved ?? emptyBoard)
    })
    return () => { cancelled = true}
  }, [])

  if (!initial) return <div>Loading...</div>

  return <Editor initial={initial} />
}

function Editor({ initial }: { initial: BoardState }) {
  const [tool, setTool] = useState<Tool>('select')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const history = useHistory(initial)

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
            tool={tool}
            onToolChange={handleToolChange}
            selectedId={selectedId}
            onSelectedIdChange={setSelectedId}
            state={history.state}
            commit={history.commit}
            live={history.live}
            checkpoint={history.checkpoint}
            undo={history.undo}
            redo={history.redo}
            initialState={initial}
          />
          <div className="canvas-hint">Scroll to zoom <span aria-hidden="true">·</span> Drag to pan</div>
        </section>
      </main>
    </div>
  )
}

export default App
