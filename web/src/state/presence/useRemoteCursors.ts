import { useCallback, useRef, useSyncExternalStore } from "react";
import type { Awareness } from "./presence";
import { buildCursors, type RemoteCursor } from "./cursor";

export function useRemoteCursors(awareness: Awareness): RemoteCursor[] {
    const cache = useRef<{ awareness: Awareness; cursors: RemoteCursor[] }>(null)

    const subscribe = useCallback((onChange: () => void) => {
        const handler = () => { cache.current = null; onChange() }
        awareness.on('change', handler)
        return () => awareness.off('change', handler)
    }, [awareness])

    const getSnapshot = useCallback(() => {
        let c = cache.current
        if(!c || c.awareness !== awareness) {
            c = { awareness, cursors: buildCursors(awareness.getStates(), awareness.clientID)}
            cache.current = c
        }

        return c.cursors
    }, [awareness])

    return useSyncExternalStore(subscribe, getSnapshot)
}