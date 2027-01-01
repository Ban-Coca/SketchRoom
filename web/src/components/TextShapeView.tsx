import { useState } from 'react'
import { Text } from 'react-konva'
import type Konva from 'konva'
import type { TextShape } from '../state/type'
import TextEditor from './TextEditor'
import type { Shape }  from '../state/type'
import { getFontStyle } from '../state/textStyle'

interface TextShapeViewProps {
    shape: TextShape
    isEditing: boolean
    draggable: boolean
    onStartEdit: (id: string) => void
    onStopEdit: () => void
    onTextChange: (id: string, text: string) => void
    onMove: (id: string, x: number, y: number) => void
    onSelect: (id: string) => void
    onResize: (id: string, changes: Partial<Shape>) => void
}

function TextShapeView({
  shape,
  isEditing,
  draggable,
  onStartEdit,
  onStopEdit,
  onTextChange,
  onMove,
  onSelect,
  onResize
}: TextShapeViewProps) {
  const [node, setNode] = useState<Konva.Text | null>(null)

  return (
    <>
      {/* The canvas Transformer tracks measured text bounds; shape.height may be stale. */}
      <Text
        id={shape.id}
        ref={setNode}
        x={shape.x}
        y={shape.y}
        width={shape.width}
        text={shape.text}
        fontSize={shape.fontSize}
        fontStyle={getFontStyle(shape.bold, shape.italic)}
        align={shape.textAlign ?? 'left'}
        fill={shape.fontColor ?? shape.fill}
        draggable={draggable}
        visible={!isEditing}
        onDblClick={() => draggable && onStartEdit(shape.id)}
        onDblTap={() => draggable && onStartEdit(shape.id)}
        onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
        onMouseDown={() => onSelect(shape.id)}
        onTransformEnd={(e) => {
          const node = e.target
          const scaleX = node.scaleX()

          node.scaleX(1)
          node.scaleY(1)

          onResize(shape.id, {
            x: node.x(),
            width: Math.max(30, node.width() * scaleX),
          })
        }}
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