import { useState } from "react";
import type { BoardState } from "../type";
import { commit, createHistory, undo, redo } from "../history";

export function useHistory(initial: BoardState) {
    const [h, setH] = useState(() => createHistory(initial))

    return {
        state: h.present,
        commit: (fn: (s: BoardState) => BoardState) => setH((cur) => commit(cur, fn(cur.present))),
        live: (fn: (s: BoardState) => BoardState) => setH((cur) => ({
            ...cur,
            present: fn(cur.present),
        })),
        checkpoint: () => setH((cur) => commit(cur, { ...cur.present })),
        undo: () => setH(undo),
        redo: () => setH(redo),
        canUndo: h.past.length > 0,
        canRedo: h.future.length > 0
    }
}