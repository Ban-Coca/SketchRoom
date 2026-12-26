import { createContext } from 'react'

export interface User { id: string; email: string; displayName: string }

export type AuthState =
  | { status: 'loading' }
  | { status: 'offline' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; user: User }

export interface Auth {
  state: AuthState
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, displayName: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)