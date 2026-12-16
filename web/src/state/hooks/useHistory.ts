import { useState } from "react";
import type { BoardState } from "../type";
import { createHistory, undo, redo } from "../history";

export function useHistory(initial: BoardState) {
    const [h, setH] = useState(() => createHistory(initial))

    return {
        state: h.present,
        undo: () => setH(undo),
        redo: () => setH(redo),
        canUndo: h.past.length > 0,
        canRedo: h.future.length > 0
    }
}