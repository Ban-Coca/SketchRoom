import { Stage, Layer, Shape, Rect, Ellipse, Transformer, Arrow, Line } from "react-konva";
import { useCallback, useEffect, useRef, useState } from "react";
import Konva from "konva"
import ShapeRenderer from "./ShapeRenderer";
import { addShape, deleteShape, duplicateShape, getPolygonPoints, updateShape } from "../state/shapes";
import type { ArrowShape, BoardState, DiamondShape, EllipseShape, FreedrawShape, RectShape, TextShape, Tool, TriangleShape, ViewState, StickyShape } from "../state/type";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Shape as ShapeType } from "../state/type";
import { saveBoard } from "../state/storage";
import { getToolForShortcut } from "../state/toolShortcuts";
import ZoomControls from "./ZoomControls";

const allAnchors = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
]
const textAnchors = ['middle-left', 'middle-right']

interface CanvasProps {
    tool: Tool
    onToolChange: (tool: Tool) => void 
    selectedId: string | null
    onSelectedIdChange: (id: string | null) => void
    state: BoardState
    commit: (fn: (state: BoardState) => BoardState) => void
    live: (fn: (state: BoardState) => BoardState) => void
    checkpoint: () => void
    undo: () => void
    redo: () => void
    initialState: BoardState
}

interface Draft {
  startX: number
  startY: number
  x: number
  y: number
  width: number
  height: number
}

export default function Canvas({
    tool,
    onToolChange,
    selectedId,
    onSelectedIdChange,
    state,
    commit,
    live,
    checkpoint,
    undo,
    redo,
    initialState
}: CanvasProps){
    const stageRef = useRef<Konva.Stage | null>(null)
    const stateRef = useRef(state)
    const viewRef = useRef<ViewState>(initialState.view ?? { x: 0, y: 0, scale: 1 })
    const surfaceRef = useRef<HTMLDivElement | null>(null)
    const [draft, setDraft] = useState<Draft | null>(null)
    const [lineDraft, setLineDraft] = useState<{ x: number, y: number, points: number[] } | null>(null)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [view, setView] = useState<ViewState>(initialState.view ?? { x: 0, y: 0, scale: 1 })
    const [size, setSize] = useState({ width: 0, height: 0 })
    const trRef = useRef<Konva.Transformer>(null)
    const clipboardRef = useRef<{ shape: ShapeType, pasteCount: number } | null>(null)
    const scaleBy = 1.05
    const selectedShape = selectedId ? state.shapes[selectedId] : undefined

    const updateCursor = useCallback((target?: Konva.Node) => {
        const stage = stageRef.current
        if (!stage) return

        let cursor = 'default'
        if (stage.isDragging()) {
            cursor = 'grabbing'
        } else if (tool === 'select') {
            if (target && target !== stage && target.draggable()) cursor = 'move'
        } else if (tool === 'text') {
            cursor = 'text'
        } else {
            cursor = 'crosshair'
        }

        stage.container().style.cursor = cursor
    }, [tool])

    useEffect(() => {
        const stage = stageRef.current
        if (!stage) return

        const pointer = stage.getPointerPosition()
        updateCursor(pointer ? stage.getIntersection(pointer) ?? stage : stage)
    }, [tool, updateCursor])

    useEffect(() => {
        stateRef.current = state
    }, [state])

    useEffect(() => {
        viewRef.current = view
    }, [view])

    useEffect(function() {
        const surface = surfaceRef.current
        if (!surface) return

        function updateSize(element: HTMLDivElement) {
            const { width, height } = element.getBoundingClientRect()
            setSize({ width, height })
        }

        const observer = new ResizeObserver(() => updateSize(surface))
        observer.observe(surface)
        updateSize(surface)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        const tr = trRef.current
        if (!tr) return

        const node = selectedId && selectedId !== editingId ? tr.getStage()?.findOne('#' + selectedId) : undefined

        tr.nodes(node ? [node] : [])
        tr.getLayer()?.batchDraw()
    }, [selectedId, editingId, state])

    useEffect(() => {
        if (selectedId && !state.shapes[selectedId]) onSelectedIdChange(null)
        if (editingId && !state.shapes[editingId]) onSelectedIdChange(null)
    }, [state, selectedId, editingId, onSelectedIdChange])

    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key !== 'Delete' && e.key !== 'Backspace') return
            if(!selectedId || editingId) return

            const tag = (e.target as HTMLElement).tagName
            if (tag === 'INPUT' || tag === 'TEXTAREA') return

            e.preventDefault()
            commit((s) => deleteShape(s, selectedId))
            onSelectedIdChange(null)
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)

    }, [selectedId, editingId, onSelectedIdChange, commit])

    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            const mod = e.ctrlKey || e.metaKey

            if(!mod) return

            const tag = (e.target as HTMLElement).tagName
            if (tag === 'INPUT' || tag === 'TEXTAREA') return
            if(editingId || draft || lineDraft) return

            const key = e.key.toLowerCase()
            if (key === 'd') {
                e.preventDefault()
                if (!selectedId) return

                const result = duplicateShape(state, selectedId)
                if (!result.id) return

                commit(() => result.state)
                onSelectedIdChange(result.id)
            } else if (key === 'c' && selectedId && state.shapes[selectedId]) {
                e.preventDefault()
                const shape = state.shapes[selectedId]
                clipboardRef.current = {
                    shape: { ...shape, ...('points' in shape ? { points: [...shape.points] } : {}) },
                    pasteCount: 0,
                }
            } else if (key === 'v' && clipboardRef.current) {
                e.preventDefault()
                const clipboard = clipboardRef.current
                const pasteCount = clipboard.pasteCount + 1
                const shape = clipboard.shape
                const pastedShape: ShapeType = {
                    ...shape,
                    id: crypto.randomUUID(),
                    x: shape.x + 20 * pasteCount,
                    y: shape.y + 20 * pasteCount,
                    ...('points' in shape ? { points: [...shape.points] } : {}),
                }
                clipboardRef.current = { ...clipboard, pasteCount }
                commit((currentState) => addShape(currentState, pastedShape))
                onSelectedIdChange(pastedShape.id)
            } else if(key === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
            else if ((key === 'z' && e.shiftKey) || key === 'y') { e.preventDefault(); redo()}
        }

        window.addEventListener('keydown', handleKeyDown)
        return () =>  window.removeEventListener('keydown', handleKeyDown)
    }, [selectedId, state, commit, onSelectedIdChange, undo, redo, editingId, draft, lineDraft])

    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || editingId || draft || lineDraft) return

            const target = e.target as HTMLElement
            if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

            const nextTool = getToolForShortcut(e.key)
            if (!nextTool) return

            e.preventDefault()
            onToolChange(nextTool)
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [onToolChange, editingId, draft, lineDraft])

    useEffect(() => {
        if (state === initialState && view === initialState.view) return
        const timer = setTimeout(() => saveBoard({ ...state, view }), 500)
        return () => clearTimeout(timer)
    }, [state, view, initialState])

    useEffect(() => {
        function flush() {
            if (document.visibilityState === 'hidden') {
                saveBoard({ ...stateRef.current, view: viewRef.current })
            }
        }
        document.addEventListener('visibilitychange', flush)
        return () => document.removeEventListener('visibilitychange', flush)
    }, [])

    const handleWheel = function(e: Konva.KonvaEventObject<WheelEvent>) {
        e.evt.preventDefault();
        const stage = stageRef.current
        if (!stage) return

        const oldScale = view.scale
        const pointer = stage.getPointerPosition()
        if (!pointer) return

        const mousePointTo = {
            x: (pointer.x - view.x) / oldScale,
            y: (pointer.y - view.y) / oldScale,
        }

        let direction = e.evt.deltaY > 0 ? -1 : 1
        if (e.evt.ctrlKey) direction = -direction
        const newScale = Math.max(
            0.1,
            Math.min(10, direction > 0 ? oldScale * scaleBy : oldScale / scaleBy),
        )

        setView({
            scale: newScale,
            x: pointer.x - mousePointTo.x * newScale,
            y: pointer.y - mousePointTo.y * newScale,
        })
    }

    const zoomTo = function(scale: number) {
        const center = { x: size.width / 2, y: size.height / 2 }
        const mousePointTo = {
            x: (center.x - view.x) / view.scale,
            y: (center.y - view.y) / view.scale,
        }
        const newScale = Math.max(0.1, Math.min(10, scale))

        setView({
            scale: newScale,
            x: center.x - mousePointTo.x * newScale,
            y: center.y - mousePointTo.y * newScale,
        })
    }

    const handleViewDragMove = function(e: Konva.KonvaEventObject<DragEvent>) {
        if (e.target !== stageRef.current) return

        updateCursor(e.target)
        setView((currentView) => ({
            ...currentView,
            x: e.target.x(),
            y: e.target.y(),
        }))
    }

    const handleViewDragEnd = function(e: Konva.KonvaEventObject<DragEvent>) {
        handleViewDragMove(e)
        const stage = stageRef.current
        if (!stage) return

        const pointer = stage.getPointerPosition()
        updateCursor(pointer ? stage.getIntersection(pointer) ?? stage : stage)
    }

    const handleShapeMove = function(id: string, x: number, y: number) {
        const shape = state.shapes[id]
        if (!shape || (shape.x === x && shape.y === y)) return

        commit(function(currentState) {
            const shape = currentState.shapes[id];
            if (!shape) return currentState;

            return {
                ...currentState,
                shapes: {
                    ...currentState.shapes,
                    [id]: { ...shape, x, y }
                }
            };
        });
    };

    function handleTextChange(id: string, text: string) {
        commit((currentState) => {
            const shape = currentState.shapes[id];
            if (!shape || (shape.type !== 'text' && shape.type !== 'sticky')) return currentState;

            return {
                ...currentState,
                shapes: {
                    ...currentState.shapes,
                    [id]: { ...shape, text },
                },
            };
        });
    }

    function handleMouseDown(e: KonvaEventObject<MouseEvent>) {
        const pos = e.target.getStage()?.getRelativePointerPosition()
        if (!pos) return

        if (tool === 'select' && e.target === e.target.getStage()) {
            onSelectedIdChange(null)
        }

        if(tool === 'rect' || tool === 'ellipse' || tool === 'triangle' || tool === 'diamond') {
            setDraft({ startX: pos.x, startY: pos.y, x: pos.x, y: pos.y, width:0, height: 0})
            return
        }

        if(tool === 'arrow' || tool === 'freedraw') {
            setLineDraft({ x: pos.x, y: pos.y, points: [0,0,0,0]})
        }
        
        if(tool === 'text') {
            const shape: TextShape = {
                id: crypto.randomUUID(),
                type: 'text',
                x: pos.x,
                y: pos.y,
                width: 200,
                height: 30,
                text: 'Text',
                fontSize: 20,
                fill: "#ffffff"
            }
            commit((s) => addShape(s, shape))
            onToolChange('select')
        }

        if(tool === 'sticky') {
            const shape: StickyShape = {
                id: crypto.randomUUID(),
                type: 'sticky',
                x: pos.x,
                y: pos.y,
                width: 200,
                height: 30,
                text: 'Sticky note',
                fontSize: 20,
                fill: "#fde68a"
            }

            commit((s) => addShape(s, shape))
            onToolChange('select')
        }
        
    }

    function handleMouseMove(e: KonvaEventObject<MouseEvent>) {
        updateCursor(e.target)
        if (!draft && !lineDraft) return
        const pos = e.target.getStage()?.getRelativePointerPosition()
        if (!pos) return

        if (draft && (tool === 'rect' || tool === 'ellipse' || tool === 'triangle' || tool === 'diamond')) {
            setDraft({
                ...draft,
                x: Math.min(draft.startX, pos.x),
                y: Math.min(draft.startY, pos.y),
                width: Math.abs(pos.x - draft.startX),
                height: Math.abs(pos.y - draft.startY),
            })
        }

        if ((tool === 'arrow') && lineDraft) {
            setLineDraft({
                ...lineDraft,
                points: [0, 0, pos.x - lineDraft.x, pos.y - lineDraft.y],
            })
        }

        if ((tool === 'freedraw') && lineDraft) {
            setLineDraft({
                ...lineDraft,
                points: [...lineDraft.points, pos.x - lineDraft.x, pos.y - lineDraft.y],
            })
        }
        
    }

    function handleMouseUp() {
        if (!draft) {
            if (!lineDraft) return

            if (tool === 'arrow') {
                const [startX, startY, endX, endY] = lineDraft.points
                const length = Math.hypot(endX - startX, endY - startY)
                if (length * view.scale >= 5) {
                    const shape: ArrowShape = {
                        id: crypto.randomUUID(),
                        type: 'arrow',
                        x: lineDraft.x,
                        y: lineDraft.y,
                        points: lineDraft.points,
                        stroke: '#60a5fa',
                        strokeWidth: 3,
                    }
                    commit((s) => addShape(s, shape))
                }
            } else if (tool === 'freedraw') {
                let length = 0
                for (let i = 2; i < lineDraft.points.length; i += 2) {
                    length += Math.hypot(
                        lineDraft.points[i] - lineDraft.points[i - 2],
                        lineDraft.points[i + 1] - lineDraft.points[i - 1],
                    )
                }
                if (length * view.scale >= 5) {
                    const shape: FreedrawShape = {
                        id: crypto.randomUUID(),
                        type: 'freedraw',
                        x: lineDraft.x,
                        y: lineDraft.y,
                        points: lineDraft.points,
                        stroke: '#60a5fa',
                        strokeWidth: 3,
                    }
                    commit((s) => addShape(s, shape))
                }
            }

            setLineDraft(null)
            onToolChange('select')
            return
        }

        const tooSmall = draft.width * view.scale < 5 && draft.height * view.scale < 5

        const geometry = {
            id: crypto.randomUUID(),
            x: tooSmall ? draft.startX : draft.x,
            y: tooSmall ? draft.startY : draft.y,
            width: tooSmall ? 120 : draft.width,
            height: tooSmall ? 80 : draft.height,
            fill: '#60a5fa',
        }
        let shape: RectShape | EllipseShape | TriangleShape | DiamondShape
        switch (tool) {
            case 'ellipse':
                shape = { ...geometry, type: 'ellipse' }
                break
            case 'triangle':
                shape = { ...geometry, type: 'triangle' }
                break
            case 'diamond':
                shape = { ...geometry, type: 'diamond' }
                break
            case 'rect':
                shape = { ...geometry, type: 'rect' }
                break
            default:
                return
        }

        commit((s) => addShape(s, shape))
        setDraft(null)
        onToolChange('select')
    }

    function handleSelect(id: string) {
        if (tool !== 'select') return
        onSelectedIdChange(id)
    }

    function handleResize(id: string, changes: Partial<ShapeType>) {
        commit((s) => updateShape(s, id, changes))
    }

    function handleLiveResize(id: string, changes: Partial<ShapeType>) {
        live((s) => updateShape(s, id, changes))
    }

    return (
        <div className="canvas-surface" ref={surfaceRef}>
            <Stage
                ref={stageRef}
                width={size.width}
                height={size.height}
                x={view.x}
                y={view.y}
                scaleX={view.scale}
                scaleY={view.scale}
                draggable={tool == 'select'}
                onWheel={handleWheel}
                onMouseEnter={(e) => updateCursor(e.target)}
                onMouseLeave={() => {
                    const stage = stageRef.current
                    if (stage && !stage.isDragging()) stage.container().style.cursor = 'default'
                }}
                onDragStart={() => updateCursor(stageRef.current ?? undefined)}
                onDragMove={handleViewDragMove}
                onDragEnd={handleViewDragEnd}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}>
                <Layer>
                <Shape
                    listening={false}
                    fill="#ccc"
                    sceneFunc={function(context, shape) {
                        const stage = stageRef.current
                        const scale = stage?.scaleX() ?? 1
                        const stageX = stage?.x() ?? 0
                        const stageY = stage?.y() ?? 0
                        const spacing = Math.max(40, 16 / scale)
                        const startX = Math.floor((-stageX / scale) / spacing) * spacing
                        const endX = Math.ceil(((size.width - stageX) / scale) / spacing) * spacing
                        const startY = Math.floor((-stageY / scale) / spacing) * spacing
                        const endY = Math.ceil(((size.height - stageY) / scale) / spacing) * spacing
                        const radius = 0.6 / scale

                        context.beginPath()
                        for (let x = startX; x <= endX; x += spacing) {
                            for (let y = startY; y <= endY; y += spacing) {
                                context.moveTo(x + radius, y)
                                context.arc(x, y, radius, 0, Math.PI * 2)
                            }
                        }
                        context.fillStrokeShape(shape)
                    }}
                />
                {draft && (
                    tool === 'ellipse' ? (
                        <Ellipse
                            x={draft.x + draft.width / 2}
                            y={draft.y + draft.height / 2}
                            radiusX={draft.width / 2}
                            radiusY={draft.height / 2}
                            fill="#60a5fa"
                            opacity={0.5}
                            listening={false}
                        />
                    ) : tool === 'triangle' || tool === 'diamond' ? (
                        <Line
                            x={draft.x}
                            y={draft.y}
                            points={getPolygonPoints(tool, draft.width, draft.height)}
                            closed
                            fill="#60a5fa"
                            opacity={0.5}
                            listening={false}
                        />
                    ) : (
                        <Rect
                            x={draft.x}
                            y={draft.y}
                            width={draft.width}
                            height={draft.height}
                            fill="#60a5fa"
                            opacity={0.5}
                            listening={false}
                        />
                    )
                )}

                {lineDraft && (
                    tool === 'arrow' ? (
                        <Arrow
                            x={lineDraft.x}
                            y={lineDraft.y}
                            points={lineDraft.points}
                            fill="#60a5fa"
                            stroke="#60a5fa"
                            strokeWidth={3}
                            listening={false}
                        />
                    ) : (
                        <Line
                            x={lineDraft.x}
                            y={lineDraft.y}
                            points={lineDraft.points}
                            fill="#60a5fa"
                            stroke="#60a5fa"
                            strokeWidth={3}
                            listening={false}
                        />
                    )
                )}
                
                {state.order.map((id) => (
                    <ShapeRenderer
                        key={id}
                        shape={state.shapes[id]}
                        draggable={tool === 'select'}
                        isEditing={editingId === id}
                        onMove={handleShapeMove}
                        onStartEdit={setEditingId}
                        onStopEdit={() => setEditingId(null)}
                        onTextChange={handleTextChange}
                        onSelect={handleSelect}
                        isSelected={selectedId === id}
                        onResize={handleResize}
                        onResizeStart={checkpoint}
                        onLiveResize={handleLiveResize}
                    />
                ))}

                <Transformer
                    ref={trRef}
                    rotateEnabled={false}
                    keepRatio={false}
                    enabledAnchors={selectedShape?.type === 'text' ? textAnchors : allAnchors}
                    boundBoxFunc={(oldBox, newBox) => 
                        newBox.width < 10 || newBox.height < 10 ? oldBox : newBox
                    }
                />
                </Layer>
            </Stage>
            <ZoomControls
                zoom={view.scale}
                onZoomOut={() => zoomTo(view.scale / scaleBy)}
                onZoomIn={() => zoomTo(view.scale * scaleBy)}
                onReset={() => zoomTo(1)}
            />
        </div>
    )
}