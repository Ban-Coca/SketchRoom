import type { BoardState } from "./type";

export interface History {
    past: BoardState[]
    present: BoardState
    future: BoardState[]
}

const LIMIT = 100

export function createHistory(initial: BoardState): History {
    return { past: [], present: initial, future: []}
}

export function commit(h: History, next: BoardState): History {
    if(next === h.present) return h
    return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [] }
}

export function undo(h: History): History {
    if (h.past.length === 0) return h

    return {
        past: h.past.slice(0, -1),
        present: h.past[h.past.length - 1],
        future: [h.present, ...h.future]
    }
}

export function redo(h: History): History {
    if (h.future.length === 0) return h
    return {
        past: [...h.past, h.present],
        present: h.future[0],
        future: h.future.slice(1)
    }
}