import { Ellipse, Rect, Arrow, Line } from "react-konva";
import type { Shape, ShapeStylePreview } from "../state/type"
import TextShapeView from "./TextShapeView";
import StickyShapeView from "./StickyShapeView";
import { getPolygonPoints } from "../state/shapeGeometry";

interface ShapeRendererProps {
    shape: Shape
    draggable: boolean
    isEditing: boolean
    onMove: (id: string, x: number, y: number) => void
    onStartEdit: (id: string) => void
    onStopEdit: () => void
    onTextChange: (id: string, text: string) => void
    onSelect: (id: string) => void
    isSelected: boolean
    onResize: (id: string, changes: Partial<Shape>) => void
    onResizeStart: () => void
    stylePreview?: ShapeStylePreview
}

function ShapeRenderer ({
    shape,
    draggable,
    isEditing,
    onMove,
    onStartEdit,
    onStopEdit,
    onTextChange,
    onSelect,
    isSelected,
    onResize,
    onResizeStart,
    stylePreview,
}: ShapeRendererProps ) {
    switch (shape.type) {
        case 'rect': 
            return (
                <Rect
                    id={shape.id}
                    height={shape.height}
                    width={shape.width}
                    x={shape.x}
                    y={shape.y}
                    fill={stylePreview?.fill !== undefined ? stylePreview.fill ?? 'rgba(0, 0, 0, 0)' : shape.fill ?? 'rgba(0, 0, 0, 0)'}
                    stroke={stylePreview?.stroke ?? shape.stroke ?? (isSelected ? '#3b82f6' : undefined)}
                    strokeWidth={stylePreview?.strokeWidth ?? shape.strokeWidth ?? (isSelected ? 2 : undefined)}
                    dash={shape.strokeStyle === 'dashed' ? [8, 4] : undefined}
                    opacity={(stylePreview?.opacity ?? shape.opacity ?? 100) / 100}
                    draggable={draggable}
                    onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
                    onMouseDown={() => onSelect(shape.id)}
                    onTransformEnd={(e) => {
                        const node = e.target
                        const scaleX = node.scaleX()
                        const scaleY = node.scaleY()

                        node.scaleX(1)
                        node.scaleY(1)

                        onResize(shape.id, {
                            x: node.x(),
                            y: node.y(),
                            width: Math.max(10, node.width() * scaleX),
                            height: Math.max(10, node.height() * scaleY)
                        })
                    }}
                />
            )
        case 'text':
            return (
                <TextShapeView
                    shape={shape}
                    stylePreview={stylePreview}
                    isEditing={isEditing}
                    draggable={draggable}
                    onStartEdit={onStartEdit}
                    onStopEdit={onStopEdit}
                    onTextChange={onTextChange}
                    onMove={onMove}
                    onSelect={onSelect}
                    onResize={onResize}
                />
            )
        case 'ellipse':
            return (
                <Ellipse
                    id={shape.id}
                    x={shape.x + shape.width / 2}
                    y={shape.y + shape.height / 2}
                    radiusX={shape.width / 2}
                    radiusY={shape.height / 2}
                    fill={stylePreview?.fill !== undefined ? stylePreview.fill ?? 'rgba(0, 0, 0, 0)' : shape.fill ?? 'rgba(0, 0, 0, 0)'}
                    stroke={stylePreview?.stroke ?? shape.stroke ?? (isSelected ? '#3b82f6' : undefined)}
                    strokeWidth={stylePreview?.strokeWidth ?? shape.strokeWidth ?? (isSelected ? 2 : undefined)}
                    dash={shape.strokeStyle === 'dashed' ? [8, 4] : undefined}
                    opacity={(stylePreview?.opacity ?? shape.opacity ?? 100) / 100}
                    draggable={draggable}
                    onDragEnd={(e) => onMove(
                        shape.id,
                        e.target.x() - e.target.width() / 2,
                        e.target.y() - e.target.height() / 2
                    )}
                    onMouseDown={() => onSelect(shape.id)}
                    onTransformEnd={(e) => {
                        const node = e.target
                        const scaleX = node.scaleX()
                        const scaleY = node.scaleY()
                        const width = Math.max(10, node.width() * scaleX)
                        const height = Math.max(10, node.height() * scaleY)
                        const centerX = node.x()
                        const centerY = node.y()

                        node.scaleX(1)
                        node.scaleY(1)

                        onResize(shape.id, {
                            x: centerX - width / 2,
                            y: centerY - height / 2,
                            width,
                            height
                        })
                    }}
                />
            )
        case 'triangle':
        case 'diamond':
            return (
                <Line
                    id={shape.id}
                    x={shape.x}
                    y={shape.y}
                    points={getPolygonPoints(shape.type, shape.width, shape.height)}
                    closed
                    fill={stylePreview?.fill !== undefined ? stylePreview.fill ?? 'rgba(0, 0, 0, 0)' : shape.fill ?? 'rgba(0, 0, 0, 0)'}
                    stroke={stylePreview?.stroke ?? shape.stroke ?? (isSelected ? '#3b82f6' : undefined)}
                    strokeWidth={stylePreview?.strokeWidth ?? shape.strokeWidth ?? (isSelected ? 2 : undefined)}
                    dash={shape.strokeStyle === 'dashed' ? [8, 4] : undefined}
                    opacity={(stylePreview?.opacity ?? shape.opacity ?? 100) / 100}
                    draggable={draggable}
                    onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
                    onMouseDown={() => onSelect(shape.id)}
                    onTransformEnd={(e) => {
                        const node = e.target
                        const scaleX = node.scaleX()
                        const scaleY = node.scaleY()

                        node.scaleX(1)
                        node.scaleY(1)

                        onResize(shape.id, {
                            x: node.x(),
                            y: node.y(),
                            width: Math.max(10, node.width() * scaleX),
                            height: Math.max(10, node.height() * scaleY),
                        })
                    }}
                />
            )
        case 'arrow':
            return (
                <Arrow
                    id={shape.id}
                    x={shape.x}
                    y={shape.y}
                    points={shape.points}
                    fill={stylePreview?.stroke ?? shape.stroke}
                    stroke={stylePreview?.stroke ?? shape.stroke}
                    strokeWidth={stylePreview?.strokeWidth ?? shape.strokeWidth}
                    dash={shape.strokeStyle === 'dashed' ? [8, 4] : undefined}
                    opacity={(stylePreview?.opacity ?? shape.opacity ?? 100) / 100}
                    hitStrokeWidth={20}
                    draggable={draggable}
                    onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
                    onMouseDown={() => onSelect(shape.id)}
                    onTransformEnd={(e) => {
                        const node = e.target
                        const scaleX = node.scaleX()
                        const scaleY = node.scaleY()

                        node.scaleX(1)
                        node.scaleY(1)

                        onResize(shape.id, {
                            x: node.x(),
                            y: node.y(),
                            points: shape.points.map((p, i) => (i % 2 === 0 ? p * scaleX : p * scaleY))
                        })
                    }}
                />
            )
        case 'freedraw':
            return (
                <Line
                    id={shape.id}
                    x={shape.x}
                    y={shape.y}
                    points={shape.points}
                    fill={stylePreview?.stroke ?? shape.stroke}
                    stroke={stylePreview?.stroke ?? shape.stroke}
                    strokeWidth={stylePreview?.strokeWidth ?? shape.strokeWidth}
                    dash={shape.strokeStyle === 'dashed' ? [8, 4] : undefined}
                    opacity={(stylePreview?.opacity ?? shape.opacity ?? 100) / 100}
                    hitStrokeWidth={20}
                    lineCap="round"
                    lineJoin="round"
                    tension={0.4}
                    draggable={draggable}
                    onDragEnd={(e) => onMove(shape.id, e.target.x(), e.target.y())}
                    onMouseDown={() => onSelect(shape.id)}
                    onTransformEnd={(e) => {
                        const node = e.target
                        const scaleX = node.scaleX()
                        const scaleY = node.scaleY()

                        node.scaleX(1)
                        node.scaleY(1)

                        onResize(shape.id, {
                            x: node.x(),
                            y: node.y(),
                            points: shape.points.map((p, i) => (i % 2 === 0 ? p * scaleX : p * scaleY))
                        })
                    }}
                />
            )
        case 'sticky':
            return (
                <StickyShapeView
                    shape={shape}
                    stylePreview={stylePreview}
                    isEditing={isEditing}
                    isSelected={isSelected}
                    draggable={draggable}
                    onStartEdit={onStartEdit}
                    onStopEdit={onStopEdit}
                    onTextChange={onTextChange}
                    onMove={onMove}
                    onSelect={onSelect}
                    onResizeStart={onResizeStart}
                    onResize={onResize}
                />
            )
    }
}

export default ShapeRenderer