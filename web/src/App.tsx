import { useState } from 'react'
import './App.css'
import Canvas from './components/Canvas'
import type { Tool } from './state/type'
import Toolbar from './components/Toolbar'

function App() {
  const [tool, setTool] = useState<Tool>('select')
  const [selectedId, setSelectedId] = useState<string | null>(null)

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
        <Toolbar tool={tool} onToolChange={handleToolChange} />
        <section className="canvas-panel" aria-label="Drawing canvas">
          <Canvas
            tool={tool}
            onToolChange={handleToolChange}
            selectedId={selectedId}
            onSelectedIdChange={setSelectedId}
          />
          <div className="canvas-hint">Scroll to zoom <span aria-hidden="true">·</span> Drag to pan</div>
        </section>
      </main>
    </div>
  )
}

export default App
