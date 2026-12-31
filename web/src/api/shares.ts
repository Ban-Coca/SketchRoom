import { api } from "./client";

export type LinkRole = 'EDITOR' | 'VIEWER'
export type ShareLink = { id: string; role: LinkRole; token: string; expiresAt: string }

export const listLinks = (boardId: string) =>
  api<ShareLink[]>(`/api/boards/${boardId}/links`)
export const createLink = (boardId: string, role: LinkRole) =>
  api<ShareLink>(`/api/boards/${boardId}/links`, { method: 'POST', body: { role } })
export const revokeLink = (boardId: string, id: string) =>
  api<void>(`/api/boards/${boardId}/links/${id}`, { method: 'DELETE' })
export const acceptLink = (token: string) =>
  api<{ boardId: string }>(`/api/share-links/${token}/accept`, { method: 'POST' })