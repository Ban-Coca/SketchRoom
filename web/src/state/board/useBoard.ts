import { useCallback, useRef, useSyncExternalStore } from 'react'
import type { BoardState } from '../type';
import { toBoardState, type BoardDoc } from './boardDoc'

export function useBoard(b: BoardDoc): BoardState {
  const cache = useRef<{ b: BoardDoc; state: BoardState; dirty: boolean } | null>(null)

  const subscribe = useCallback(
    (onChange: () => void) => {
      const handler = () => {
        if (cache.current) cache.current.dirty = true
        onChange()
      }
      b.shapes.observeDeep(handler)
      b.order.observe(handler)
      return () => {
        b.shapes.unobserveDeep(handler)
        b.order.unobserve(handler)
      }
    },
    [b],
  )

  const getSnapshot = useCallback(() => {
    const cached = cache.current
    if (cached && cached.b === b && !cached.dirty) return cached.state

    const previous = cached?.b === b ? cached.state : undefined
    const state = toBoardState(b, previous)
    cache.current = { b, state, dirty: false }
    return state
  }, [b])

  return useSyncExternalStore(subscribe, getSnapshot)
}