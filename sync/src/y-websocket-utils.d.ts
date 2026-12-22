declare module 'y-websocket/bin/utils' {
    import type { IncomingMessage } from "node:http";
    import type * as Y from 'yjs'
    import type { WebSocket } from "ws";

    export function setupWSConnection(
        conn: WebSocket,
        req: IncomingMessage,
        opt?: { docName?: string, gc?: boolean }
    ): void

    export function setPersistence(
        p: {
            bindState: (docName: string, doc: Y.Doc) => void | Promise<void>
            writeState: (docName: string, doc: Y.Doc) => Promise<unknown>
            provider: unknown
        } | null
    ): void
}