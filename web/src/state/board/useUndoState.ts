import { useSyncExternalStore } from "react";
import type { BoardDoc } from "./boardDoc";

export function useUndoState(b: BoardDoc) {
    const um = b.undoManager

    const subscribe = (onChange: () => void) => {
        um.on('stack-item-added', onChange)
        um.on('stack-item-popped', onChange)
        um.on('stack-cleared', onChange)
        return () => {
            um.off('stack-item-added', onChange)
            um.off('stack-item-popped', onChange)
            um.off('stack-cleared', onChange)
        }
    }

    const canUndo = useSyncExternalStore(subscribe, () => um.undoStack.length > 0)
    const canRedo = useSyncExternalStore(subscribe, () => um.redoStack.length > 0)

    return { canUndo, canRedo}
}