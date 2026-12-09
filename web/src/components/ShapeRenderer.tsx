import { Rect, Text } from "react-konva";
import type Konva from "konva";
import type { Shape } from "../state/type"

interface ShapeRendererProps {
    shape: Shape
    draggable: boolean
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => void
}

function ShapeRenderer ({ shape, draggable, onDragEnd }: ShapeRendererProps ) {
    switch (shape.type) {
        case 'rect': 
            return (
                <Rect
                    height={shape.height}
                    width={shape.width}
                    x={shape.x}
                    y={shape.y}
                    fill={shape.fill}
                    draggable={draggable}
                    onDragEnd={onDragEnd}
                />
            )
        case 'text':
            return (
                <Text
                    width={shape.width}
                    x={shape.x}
                    y={shape.y}
                    text={shape.text}
                    fontSize={shape.fontSize}
                    draggable={draggable}
                    onDragEnd={onDragEnd}
                    fill={shape.fill}
                />
            )
    }
}

export default ShapeRenderer