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

export const storageName = (userId: string, boardId: string) => `sketchroom:${userId}:${boardId}`

export function connectBoard(b: BoardDoc, boardId: string, userId: string): BoardLink {
    const persistence = new IndexeddbPersistence(storageName(userId, boardId), b.doc)
    const provider = new WebsocketProvider(SYNC_URL, boardId, b.doc)

    return {
        provider,
        persistence,
        destroy() {
            provider.destroy()
            void persistence.destroy()
        },
    }
}