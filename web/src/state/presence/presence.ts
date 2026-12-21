import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import type { WebsocketProvider } from 'y-websocket'

export type Awareness = WebsocketProvider['awareness']

export interface UserInfo { id: string; name: string; color: string }
export interface Peer extends UserInfo { isMe: boolean; tabs: number }

const MAX_NAME = 24
const HEX = /^#[0-9a-fA-F]{6}$/
const KEY = 'sketchroom-identity'
const PALETTE = ['#ef4444', '#f97316', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777']

export function parseUser(raw: unknown): UserInfo | null {
    if (typeof raw !== 'object' || raw === null) return null
    const u = raw as Record<string, unknown>
    if (typeof u.id !== 'string' || u.id.length === 0 || u.id.length > 64) return null
    if (typeof u.name !== 'string') return null
    const name = u.name.trim().slice(0, MAX_NAME)
    if (!name) return null
    const color = typeof u.color === 'string' && HEX.test(u.color) ? u.color : '#64748b'
    return { id: u.id, name, color }
}

export function createIdentity(name: string): UserInfo {
    return {
        id: crypto.randomUUID(),
        name: name.trim().slice(0, MAX_NAME),
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)]
    }
}

export function loadIdentity(): UserInfo | null {
    try {
        const raw = localStorage.getItem(KEY)
        return raw ? parseUser(JSON.parse(raw)) : null
    } catch {
        return null
    }
}

export function saveIdentity(user: UserInfo): void {
    try {
        localStorage.setItem(KEY, JSON.stringify(user))
    } catch{
        /*  */
    }
}

export function usePublishIdentity(awareness: Awareness, user: UserInfo): void {
  useEffect(() => {
    awareness.setLocalStateField('user', user)
  }, [awareness, user])
}

export function buildPeers(states: Map<number, Record<string, unknown>>, myId: string): Peer[] {
  const byId = new Map<string, Peer>()
  for (const state of states.values()) {
    const user = parseUser(state.user)
    if (!user) continue // not published yet, or invalid
    const existing = byId.get(user.id)
    if (existing) existing.tabs += 1
    else byId.set(user.id, { ...user, isMe: user.id === myId, tabs: 1 })
  }
  return [...byId.values()].sort((a, b) =>
    a.isMe !== b.isMe
      ? (a.isMe ? -1 : 1)
      : a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  )
}

export function usePresence(awareness: Awareness, myId: string): Peer[] {
  const cache = useRef<{ awareness: Awareness; myId: string; peers: Peer[] } | null>(null)

  const subscribe = useCallback(
    (onChange: () => void) => {
      const handler = () => { cache.current = null; onChange() }
      awareness.on('change', handler)
      return () => awareness.off('change', handler)
    },
    [awareness],
  )

  const getSnapshot = useCallback(() => {
    let c = cache.current
    if (!c || c.awareness !== awareness || c.myId !== myId) {
      c = { awareness, myId, peers: buildPeers(awareness.getStates(), myId) }
      cache.current = c
    }
    return c.peers
  }, [awareness, myId])

  return useSyncExternalStore(subscribe, getSnapshot)
}