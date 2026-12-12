import { get, set } from 'idb-keyval'
import type { BoardState } from './type'

const KEY = 'sketchroom-key123'
const SHAPE_TYPES = ['rect', 'ellipse', 'triangle', 'diamond', 'arrow', 'freedraw', 'text', 'sticky']

export async function loadBoard(): Promise<BoardState | null> {
    try {
        const saved = await get(KEY)
        return isValidBoard(saved) ? saved.board : null
    } catch {
        return null
    }
}

export async function saveBoard(board: BoardState): Promise<void>{
    try {
        await set(KEY, {version: 1, board})
    } catch {
        // saving...
    }
}

function isValidBoard(saved: unknown): saved is { version: number; board: BoardState} {
    if (typeof saved !== 'object' || saved === null) return false
    const board = (saved as {board?: BoardState}).board
    if(!board || typeof board.shapes !== 'object' || !Array.isArray(board.order)) return false
    if (board.view) {
        const { x, y, scale } = board.view
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(scale) || scale <= 0) return false
    }

    return board.order.every((id) => {
        const shape = board.shapes[id]
        return shape && SHAPE_TYPES.includes(shape.type)
    })
}