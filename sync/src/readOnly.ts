import * as decoding from 'lib0/decoding'
import type { WebSocket } from 'ws'

const SYNC = 0
const AWARENESS = 1
const SYNC_STEP_1 = 0

export function allowedForViewer(data: ArrayBuffer | Uint8Array): boolean {
    try {
        const decoder = decoding.createDecoder(new Uint8Array(data))
        const type = decoding.readVarUint(decoder)
        if(type === AWARENESS) return true
        return type === SYNC && decoding.readVarUint(decoder) === SYNC_STEP_1
    } catch {
        return false
    }
}

export function makeReadOnly(ws: WebSocket) {
  const on = ws.on.bind(ws)
  ws.on = ((event: string, listener: (...args: any[]) => void) =>
    on(event, event !== 'message' ? listener : (data: ArrayBuffer, ...rest: unknown[]) => {
      if (allowedForViewer(data)) listener(data, ...rest)
    })) as WebSocket['on']
}