import { Rect } from "react-konva";
import type { Shape } from "../state/type"
import TextShapeView from "./TextShapeView";

interface ShapeRendererProps {
    shape: Shape
    draggable: boolean
    isEditing: boolean
    onMove: (id: string, x: number, y: number) => void
    onStartEdit: (id: string) => void
    onStopEdit: () => void
    onTextChange: (id: string, text: string) => void
}

function ShapeRenderer ({
    shape,
    draggable,
    isEditing,
    onMove,
    onStartEdit,
    onStopEdit,
    onTextChange,
}: ShapeRendererProps ) {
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
                    onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
                />
            )
        case 'text':
            return (
                <TextShapeView
                    shape={shape}
                    isEditing={isEditing}
                    draggable={draggable}
                    onStartEdit={onStartEdit}
                    onStopEdit={onStopEdit}
                    onTextChange={onTextChange}
                    onMove={onMove}
                />
            )
    }
}

export default ShapeRenderer