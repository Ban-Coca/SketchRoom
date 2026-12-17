import { WebsocketProvider } from 'y-websocket'
import { IndexeddbPersistence } from 'y-indexeddb'
import type { BoardDoc } from './boardDoc'

export const ROOM = 'sketchroom-dev'
const SYNC_URL = import.meta.env.VITE_SYNC_URL ?? 'ws://localhost:1234'

export interface BoardLink {
    provider: WebsocketProvider
    persistence: IndexeddbPersistence
    destroy: () => void
}

export function connectBoard(b: BoardDoc, room = ROOM): BoardLink {
    const persistence = new IndexeddbPersistence(room, b.doc)
    const provider = new WebsocketProvider(SYNC_URL, room, b.doc)

    return {
        provider,
        persistence,
        destroy() {
            provider.destroy()
            void persistence.destroy()
        },
    }
}