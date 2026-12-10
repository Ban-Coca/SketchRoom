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
    <>
      <Toolbar tool={tool} onToolChange={handleToolChange}/>
      <Canvas
        tool={tool}
        onToolChange={handleToolChange}
        selectedId={selectedId}
        onSelectedIdChange={setSelectedId}
      />
    </>
  )
}

export default App
