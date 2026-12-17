import * as Y from 'yjs'
import type { BoardState, Shape } from '../type'

const SHAPE_TYPES = ['rect', 'ellipse', 'arrow', 'freedraw', 'sticky', 'text', 'diamond', 'triangle']
export const LOCAL = 'local'

export interface BoardDoc {
    doc: Y.Doc
    shapes: Y.Map<Y.Map<unknown>>
    order: Y.Array<string>
    undoManager: Y.UndoManager
}

export function createBoardDoc(doc: Y.Doc = new Y.Doc()): BoardDoc {
    const shapes = doc.getMap<Y.Map<unknown>>('shapes')
    const order = doc.getArray<string>('order')
    return {
        doc,
        shapes,
        order,
        undoManager: new Y.UndoManager([shapes, order], {
            trackedOrigins: new Set([LOCAL]),
            captureTimeout: 0
        })
    }
}

export function addShape(b: BoardDoc, shape: Shape): void {
    b.doc.transact(() => {
        const ymap = new Y.Map<unknown>()
        for(const [key, value] of Object.entries(shape)){
            if(value !== undefined) ymap.set(key, value)
        }
        b.shapes.set(shape.id, ymap)
        b.order.push([shape.id])
    }, LOCAL)
    console.log('[boardDoc] addShape succeeded:', shape.id)
}

export function updateShape(b: BoardDoc, id: string, changes: Partial<Shape>): void {
    const ymap = b.shapes.get(id)
    if (!ymap) return

    b.doc.transact(() => {
        for( const [key, value] of Object.entries(changes)){
            if (key === 'id' || key === 'type' || value === undefined) continue
            if (ymap.get(key) !== value) ymap.set(key, value)
        }
    }, LOCAL)
    console.log('[boardDoc] updateShape succeeded:', id)
}

export function deleteShape(b: BoardDoc, id: string): void {
    b.doc.transact(() => {
        b.shapes.delete(id)

        const ids = b.order.toArray()
        for(let i=ids.length-1; i>=0; i--){
            if(ids[i] === id) b.order.delete(i, 1)
        }
    }, LOCAL)
    console.log('[boardDoc] deleteShape succeeded:', id)
}

function moveShape(
    b: BoardDoc,
    id: string,
    getTargetIndex: (currentIndex: number, remainingLength: number) => number,
): void {
    if (!b.shapes.has(id)) return

    const currentOrder = b.order.toArray()
    const currentIndex = currentOrder.indexOf(id)
    if (currentIndex === -1) return

    const remaining = currentOrder.filter((shapeId) => shapeId !== id)
    const targetIndex = Math.max(0, Math.min(getTargetIndex(currentIndex, remaining.length), remaining.length))
    const nextOrder = [
        ...remaining.slice(0, targetIndex),
        id,
        ...remaining.slice(targetIndex),
    ]

    if (nextOrder.length === currentOrder.length && nextOrder.every((shapeId, index) => shapeId === currentOrder[index])) {
        return
    }

    b.doc.transact(() => {
        for (let index = currentOrder.length - 1; index >= 0; index--) {
            if (currentOrder[index] === id) b.order.delete(index, 1)
        }
        b.order.insert(targetIndex, [id])
    }, LOCAL)
}

export function bringToFront(b: BoardDoc, id: string): void {
    moveShape(b, id, (_currentIndex, remainingLength) => remainingLength)
}

export function sendToBack(b: BoardDoc, id: string): void {
    moveShape(b, id, () => 0)
}

export function bringForward(b: BoardDoc, id: string): void {
    moveShape(b, id, (currentIndex) => currentIndex + 1)
}

export function sendBackward(b: BoardDoc, id: string): void {
    moveShape(b, id, (currentIndex) => currentIndex - 1)
}

function sameShapeFields(current: Partial<Shape>, previous: Shape): boolean {
    const currentFields = Object.entries(current)
    const previousFields = new Map<string, unknown>(Object.entries(previous))
    if (currentFields.length !== previousFields.size) return false

    return currentFields.every(([key, currentValue]) => {
        if (!previousFields.has(key)) return false
        const previousValue = previousFields.get(key)
        if (key === 'points' && Array.isArray(currentValue) && Array.isArray(previousValue)) {
            return currentValue.length === previousValue.length
                && currentValue.every((point, index) => point === previousValue[index])
        }
        return currentValue === previousValue
    })
}

export function toBoardState(b: BoardDoc, prev?: BoardState): BoardState {
    const shapes: Record<string, Shape> = {}
    b.shapes.forEach((ymap, id) => {
        const json = ymap.toJSON() as Partial<Shape>
        if(typeof json.id === 'string' && SHAPE_TYPES.includes(json.type as string)) {
            const previousShape = prev?.shapes[id]
            shapes[id] = previousShape && sameShapeFields(json, previousShape)
                ? previousShape
                : json as Shape
        }
    })

    const seen = new Set<string>()
    const order: string[] = []
    for(const id of b.order.toArray()) {
        if(shapes[id] && !seen.has(id)) {
            seen.add(id)
            order.push(id)
        }
    }


    const stranded = Object.keys(shapes).filter((id) => !seen.has(id)).sort()
    order.push(...stranded)

    return { shapes, order}
}