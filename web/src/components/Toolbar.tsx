import type { Tool } from "../state/type";
import { IconPointer2, IconRectangle, IconLetterT } from '@tabler/icons-react';

interface ToolbarProps {
    tool: Tool
    onToolChange: (tool: Tool) => void
}

const tools = [
    { id: 'select', label: "Select", icon: IconPointer2},
    { id: 'rect', label: "Rectangle", icon: IconRectangle},
    { id: 'text', label: "Text", icon: IconLetterT}
] as const

function Toolbar ({ tool, onToolChange }: ToolbarProps) {
    return (
        <div>
            {tools.map((t) => (
                <button
                    key={t.id}
                    onClick={() => onToolChange(t.id)}
                    className={`rounded-md px-3 py-1.5 text-sm text-white ${
                        tool === t.id ? 'bg-blue-600' : 'hover:bg-neutral-700'
                    }`}
                >
                    {t.label}
                </button>
            ))}
        </div>
    )
}

export default Toolbar