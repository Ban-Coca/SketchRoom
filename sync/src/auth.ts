import { randomUUID } from "crypto";
import { log } from "./logger";

const API_URL = process.env.API_URL ?? 'http://localhost:8080'

export type Role = 'OWNER' | 'VIEWER' | 'EDITOR'
export type Access = { ok: true; role: Role } | { ok: false; code: 4401 | 4503 | 4404 }

export async function getAccess(boardId: string, token: string): Promise<Access> {
    try {
        const res = await fetch(`${API_URL}/api/boards/${boardId}`, {
        headers: { Cookie: `sketchroom_token=${token}`, 'X-Request-Id': randomUUID() },
        signal: AbortSignal.timeout(3000),
        })
        if (!res.ok) log('warn', 'auth.api_response', { status: res.status })
        if (res.status === 401) return { ok: false, code: 4401 }
        if (res.status === 404) return { ok: false, code: 4404 }
        if (!res.ok) return { ok: false, code: 4503 }

        const { role } = (await res.json()) as { role?: string }
        if (role === 'OWNER' || role === 'EDITOR' || role === 'VIEWER') return { ok: true, role }
        return { ok: false, code: 4503 }
    } catch (error) {
        log('error', 'auth.api_unreachable', { url: API_URL, error: String((error as Error).cause ?? error) })
        return { ok: false, code: 4503 }
    }
}