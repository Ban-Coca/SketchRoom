import { useState } from 'react'
import { Text } from 'react-konva'
import type Konva from 'konva'
import type { TextShape } from '../state/type'
import TextEditor from './TextEditor'

interface TextShapeViewProps {
    shape: TextShape
    isEditing: boolean
    draggable: boolean
    onStartEdit: (id: string) => void
    onStopEdit: () => void
    onTextChange: (id: string, text: string) => void
    onMove: (id: string, x: number, y: number) => void
}

function TextShapeView({
  shape,
  isEditing,
  draggable,
  onStartEdit,
  onStopEdit,
  onTextChange,
  onMove,
}: TextShapeViewProps) {
  const [node, setNode] = useState<Konva.Text | null>(null)

  return (
    <>
      <Text
        ref={setNode}
        x={shape.x}
        y={shape.y}
        width={shape.width}
        text={shape.text}
        fontSize={shape.fontSize}
        fill={shape.fill}
        draggable={draggable}
        visible={!isEditing}
        onDblClick={() => draggable && onStartEdit(shape.id)}
        onDblTap={() => draggable && onStartEdit(shape.id)}
        onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
      />
      {isEditing && node && (
        <TextEditor
          textNode={node}
          onChange={(value) => onTextChange(shape.id, value)}
          onClose={onStopEdit}
        />
      )}
    </>
  )
}

export default TextShapeView