import { useAuth } from "./useAuth"
import { useMemo } from "react"
import { colorFor } from "@/state/presence"

export function useIdentity() {
  const { state } = useAuth()
  const user = state.status === 'signed-in' ? state.user : null
  return useMemo(
    () => user && { id: user.id, name: user.displayName, color: colorFor(user.id) },
    [user],
  )
}