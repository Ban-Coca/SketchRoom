import { WebsocketProvider } from 'y-websocket'
import { IndexeddbPersistence } from 'y-indexeddb'
import type { BoardDoc } from './boardDoc'

export const ROOM = 'sketchroom-dev'
const SYNC_URL = import.meta.env.VITE_SYNC_URL ?? 'ws://localhost:1234'

export interface BoardLink {
    provider: WebsocketProvider
    persistence: IndexeddbPersistence | null
    destroy: () => void
}

export const storageName = (userId: string, boardId: string) => `sketchroom:${userId}:${boardId}`

export function connectBoard(b: BoardDoc, boardId: string, userId: string, canEdit: boolean): BoardLink {
    const dbName = storageName(userId, boardId)
    if(!canEdit) indexedDB.deleteDatabase(dbName)

    const persistence = canEdit ? new IndexeddbPersistence(dbName, b.doc) : null
    const provider = new WebsocketProvider(SYNC_URL, boardId, b.doc, { disableBc: !canEdit})

    return {
        provider,
        persistence,
        destroy() {
            provider.destroy()
            void persistence?.destroy()
        },
    }
}