import { useState } from 'react'
import { Rect, Text, Group } from 'react-konva'
import type Konva from 'konva'
import type { StickyShape } from '../state/type'
import type { Shape } from '../state/type'
import TextEditor from './TextEditor'
import { getFontStyle } from '../state/textStyle'

interface StickyShapeViewProps {
    shape: StickyShape
    isEditing: boolean
    isSelected: boolean
    draggable: boolean
    onStartEdit: (id: string) => void
    onStopEdit: () => void
    onTextChange: (id: string, text: string) => void
    onMove: (id: string, x: number, y: number) => void
    onSelect: (id: string) => void
    onResizeStart: () => void
    onResize: (id: string, changes: Partial<Shape>) => void
}

const PADDING = 12

function StickyShapeView({
  shape,
  isEditing,
  isSelected,
  draggable,
  onStartEdit,
  onStopEdit,
  onTextChange,
  onMove,
  onSelect,
  onResizeStart,
  onResize,
}: StickyShapeViewProps) {
  const [node, setNode] = useState<Konva.Text | null>(null)

  return (
        <>
            {isSelected && (
                <Rect
                    x={shape.x}
                    y={shape.y}
                    width={shape.width}
                    height={shape.height}
                    fillEnabled={false}
                    stroke="#3b82f6"
                    strokeWidth={2}
                    listening={false}
                />
            )}
            <Group
                id={shape.id}
                x={shape.x}
                y={shape.y}
                draggable={draggable}
                onMouseDown={() => onSelect(shape.id)}
                onDblClick={() => onStartEdit(shape.id)}
                onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
                onTransformStart={onResizeStart}
                onTransformEnd={(e) => {
                    const node = e.target
                    const scaleX = node.scaleX()
                    const scaleY = node.scaleY()

                    const changes = {
                        x: node.x(),
                        y: node.y(),
                        width: Math.max(60, shape.width * scaleX),
                        height: Math.max(60, shape.height * scaleY),
                    }

                    node.scaleX(1)
                    node.scaleY(1)

                    onResize(shape.id, changes)
                }}
            >
                <Rect
                    width={shape.width}
                    height={shape.height}
                    fill={shape.fill ?? 'rgba(0, 0, 0, 0)'}
                    shadowColor='black'
                    shadowBlur={8}
                    shadowOpacity={0.25}
                    shadowOffset={{ x: 2, y: 3 }}
                />
                <Text
                    ref={setNode}
                    x={PADDING}
                    y={PADDING}
                    width={shape.width - PADDING * 2}
                    text={shape.text}
                    fontSize={shape.fontSize}
                    fontStyle={getFontStyle(shape.bold, shape.italic)}
                    align={shape.textAlign ?? 'left'}
                    fill={shape.fontColor ?? '#1f2937'}
                    visible={!isEditing}
                    listening={false}
                />
            </Group>
        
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

export default StickyShapeView