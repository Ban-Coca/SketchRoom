import type { BoardState, Shape } from "./type";

export function getPolygonPoints(type: 'triangle' | 'diamond', width: number, height: number): number[] {
    if (type === 'triangle') return [width / 2, 0, width, height, 0, height]
    return [width / 2, 0, width, height / 2, width / 2, height, 0, height / 2]
}

function addShape(state: BoardState, shape: Shape): BoardState {
    return {
        ...state,
        shapes: { ...state.shapes, [shape.id]: shape},
        order: [...state.order, shape.id]
    }
}

function updateShape(state: BoardState, id: string, changes: Partial<Shape>): BoardState {
    return {
        ...state,
        shapes: { ...state.shapes, [id]: { ...state.shapes[id], ...changes } as Shape },
        order: state.order
    }
}

function deleteShape(state: BoardState, id: string): BoardState {
    const remainingShapes = { ...state.shapes }
    delete remainingShapes[id]
     
    return {
        ...state,
        shapes: remainingShapes,
        order: state.order.filter((x) => x !== id)
    }
}

function duplicateShape(state: BoardState, id: string, offset = 20): { state: BoardState, id: string | null } {
    const shape = state.shapes[id]
    if (!shape) return { state, id: null }

    const newId = crypto.randomUUID()
    const copy: Shape = {
        ...shape,
        id: newId,
        x: shape.x + offset,
        y: shape.y + offset,
        ...('points' in shape ? { points: [...shape.points] } : {}),
    }

    return {
        state: {
            ...state,
            shapes: { ...state.shapes, [newId]: copy },
            order: [...state.order, newId],
        },
        id: newId,
    }
}

export { addShape, updateShape, deleteShape, duplicateShape }