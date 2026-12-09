import { useState } from 'react'
import './App.css'
import Canvas from './components/Canvas'
import type { Tool } from './state/type'
import Toolbar from './components/Toolbar'

function App() {
  const [tool, setTool] = useState<Tool>('select')

  return (
    <>
      <Toolbar tool={tool} onToolChange={setTool}/>
      <Canvas tool={tool} onToolChange={setTool}/>
    </>
  )
}

export default App
