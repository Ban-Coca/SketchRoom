import type { Role } from "@/state/type";
import { api } from "./client";

export interface Board {
    id: string
    title: string
    role: Role
    updatedAt: string
}

export const listBoards = () => api<Board[]>('/api/boards')
export const getBoard = (id: string) => api<Board>(`/api/boards/${encodeURIComponent(id)}`)
export const createBoard = (title: string) => api<Board>('/api/boards', { method: 'POST', body: { title } })
export const renameBoard = (id: string, title: string) =>
  api<Board>(`/api/boards/${id}`, { method: 'PATCH', body: { title } })
export const deleteBoard = (id: string) => api<void>(`/api/boards/${id}`, { method: 'DELETE' })