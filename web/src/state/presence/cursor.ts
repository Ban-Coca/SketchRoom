import { parseUser } from "./presence";
import type { UserInfo } from "./presence";

const LIMIT = 1e7

export function parsePoint(raw: unknown): { x: number; y: number } | null {
    if (typeof raw !== 'object' || raw === null) return null
    const { x, y } = raw as Record<string, unknown>
    if (typeof x !== 'number' || typeof y !== 'number') return null
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    if (Math.abs(x) > LIMIT || Math.abs(y) > LIMIT) return null
    return { x, y }
}

export interface RemoteCursor { clientId: number; user: UserInfo; x: number; y: number }

export function buildCursors(
  states: Map<number, Record<string, unknown>>,
  myClientId: number,
): RemoteCursor[] {
    const out: RemoteCursor[] = []
    for (const [clientId, state] of states) {
        if (clientId === myClientId) continue
        const user = parseUser(state.user)
        const pos = parsePoint(state.cursor)
        if (user && pos) out.push({ clientId, user, ...pos })
    }
    return out.sort((a, b) => a.clientId - b.clientId)
}