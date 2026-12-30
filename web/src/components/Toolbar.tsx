import {
  IconArrowBackUp,
  IconArrowBarRight,
  IconArrowForwardUp,
  IconCircle,
  IconDiamond,
  IconLetterT,
  IconPencil,
  IconPointer2,
  IconRectangle,
  IconSticker,
  IconTriangle,
} from '@tabler/icons-react'
import type { Tool } from '../state/type'
import { getShortcutForTool } from '../state/toolShortcuts'

interface ToolbarProps {
  tool: Tool
  canEdit: boolean
  onToolChange: (tool: Tool) => void
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
}

type ToolbarItem = {
  id: Tool | 'undo' | 'redo'
  label: string
  shortcut?: string
  icon: typeof IconPointer2
  group: 'selection' | 'shapes' | 'text' | 'history'
}

const toolbarItems: ToolbarItem[] = [
  { id: 'select', label: 'Select', icon: IconPointer2, group: 'selection' },
  { id: 'rect', label: 'Rectangle', icon: IconRectangle, group: 'shapes' },
  { id: 'ellipse', label: 'Ellipse', icon: IconCircle, group: 'shapes' },
  { id: 'triangle', label: 'Triangle', icon: IconTriangle, group: 'shapes' },
  { id: 'diamond', label: 'Diamond', icon: IconDiamond, group: 'shapes' },
  { id: 'arrow', label: 'Arrow', icon: IconArrowBarRight, group: 'shapes' },
  { id: 'freedraw', label: 'Free draw', icon: IconPencil, group: 'shapes' },
  { id: 'text', label: 'Text', icon: IconLetterT, group: 'text' },
  { id: 'sticky', label: 'Sticky note', icon: IconSticker, group: 'text' },
  { id: 'undo', label: 'Undo', icon: IconArrowBackUp, group: 'history' },
  { id: 'redo', label: 'Redo', icon: IconArrowForwardUp, group: 'history' },
]

const groups: ToolbarItem['group'][] = ['selection', 'shapes', 'text', 'history']

function Toolbar({ tool, canEdit, onToolChange, onUndo, onRedo, canUndo, canRedo }: ToolbarProps) {
  return (
    <nav className="toolbar" aria-label="Canvas tools">
      {groups.map((group) => (
        <div className="toolbar-group" key={group}>
          {toolbarItems
            .filter((item) => item.group === group && (canEdit || item.id === 'select'))
            .map((item) => {
              const Icon = item.icon
              const isHistoryAction = item.id === 'undo' || item.id === 'redo'
              const isActive = !isHistoryAction && tool === item.id
              const isDisabled = item.id === 'undo'
                ? !canEdit || !canUndo
                : item.id === 'redo'
                  ? !canEdit || !canRedo
                  : false
              const shortcut = item.id === 'undo' || item.id === 'redo' ? undefined : getShortcutForTool(item.id)
              const tooltip = shortcut ? `${item.label} (${shortcut.toUpperCase()})` : item.label

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`tool-button${isActive ? ' is-active' : ''}`}
                  aria-label={item.label}
                  aria-pressed={isActive}
                  aria-disabled={isDisabled}
                  disabled={isDisabled}
                  title={tooltip}
                  onClick={() => {
                    if (item.id === 'undo') {
                      onUndo()
                      return
                    }
                    if (item.id === 'redo') {
                      onRedo()
                      return
                    }
                    onToolChange(item.id)
                  }}
                >
                  <Icon
                    className="tool-icon"
                    size={20}
                    stroke={isActive ? 2.2 : 1.8}
                    fill={isActive ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
        </div>
      ))}
    </nav>
  )
}

export default Toolbar
