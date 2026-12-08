import type { BoardState, Shape } from "./type";

function addShape(state: BoardState, shape: Shape): BoardState {
    return {
        shapes: { ...state.shapes, [shape.id]: shape},
        order: [...state.order, shape.id]
    }
}

function updateShape(state: BoardState, shape: Shape, id: string, changes: Partial<Shape>): BoardState {
    return {
        shapes: { ...state.shapes, [id]: { ...state.shapes[id], ...changes } as Shape },
        order: [...state.order, shape.id]
    }
}

function deleteShape(state: BoardState, id: string): BoardState {
    const remainingShapes = { ...state.shapes }
    delete remainingShapes[id]
     
    return {
        shapes: remainingShapes,
        order: state.order.filter((x) => x !== id)
    }
}

export { addShape, updateShape, deleteShape}