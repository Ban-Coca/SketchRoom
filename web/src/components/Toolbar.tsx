import { IconArrowBarRight, IconCircle, IconLetterT, IconPencil, IconPointer2, IconRectangle, IconSticker } from '@tabler/icons-react'
import type { Tool } from '../state/type'

interface ToolbarProps {
  tool: Tool
  onToolChange: (tool: Tool) => void
}

const toolGroups = [
  {
    label: 'Tools',
    tools: [
      { id: 'select', label: 'Select', icon: IconPointer2 },
      { id: 'rect', label: 'Rectangle', icon: IconRectangle },
      { id: 'text', label: 'Text', icon: IconLetterT },
      { id: 'ellipse', label: 'Ellipse', icon: IconCircle },
      { id: 'arrow', label: 'Arrow', icon: IconArrowBarRight },
      { id: 'freedraw', label: 'Draw', icon: IconPencil },
      { id: 'sticky', label: 'Sticky Note', icon: IconSticker}

    ],
  },
] satisfies {
  label: string
  tools: { id: Tool; label: string; icon: typeof IconPointer2 }[]
}[]

function Toolbar({ tool, onToolChange }: ToolbarProps) {
  return (
    <nav className="toolbar" aria-label="Canvas tools">
      {toolGroups.map((group) => (
        <div className="toolbar-group" key={group.label}>
          <h2 className="toolbar-group-label">{group.label}</h2>
          <div className="toolbar-items">
            {group.tools.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`tool-button${tool === item.id ? ' is-active' : ''}`}
                  aria-label={item.label}
                  aria-pressed={tool === item.id}
                  title={item.label}
                  onClick={() => onToolChange(item.id)}
                >
                  <Icon className="tool-icon" size={20} stroke={1.8} aria-hidden="true" />
                  <span className="tool-label">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <div className="toolbar-footer">
        <span className="toolbar-footer-label">ACTIVE TOOL</span>
        <span className="toolbar-footer-value">
          {toolGroups.flatMap((group) => group.tools).find((item) => item.id === tool)?.label ?? tool}
        </span>
      </div>
    </nav>
  )
}

export default Toolbar
