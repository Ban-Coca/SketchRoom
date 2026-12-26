const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080"

export class ApiError extends Error {
    status: number
    constructor(status: number, message: string){
        super(message)
        this.status = status
    }
}

let onUnauthorized: () => void = () => {}

export function setUnauthorizedHandler(handler: () => void) { onUnauthorized = handler }

function csrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)
    return match ? decodeURIComponent(match[1]) : ''
}

export async function refreshCsrf(): Promise<void> {
    await fetch(`${API_URL}/api/csrf`, { credentials: 'include'})
}

interface Options { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown }

export async function api<T>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
    const send = () => {
        const headers: Record<string, string> = {}
        if (body !== undefined) headers['Content-Type'] = 'application/json'
        if (method !== 'GET') headers['X-XSRF-TOKEN'] = csrfToken()
        return fetch(`${API_URL}${path}`, {
        method,
        headers,
        credentials: 'include',
        body: body === undefined ? undefined : JSON.stringify(body),
        })
    }

    let res = await send()
    if (res.status === 403 && method !== 'GET') {  // possibly a stale CSRF token: retry once
        await refreshCsrf()
        res = await send()
    }
    if (res.status === 401 && !path.startsWith('/api/auth/')) onUnauthorized()
    if (!res.ok) {
        const problem = (await res.json().catch(() => null)) as { detail?: string } | null
        throw new ApiError(res.status, problem?.detail ?? `Request failed (${res.status})`)
    }
    return (res.status === 204 ? undefined : await res.json()) as T
}
