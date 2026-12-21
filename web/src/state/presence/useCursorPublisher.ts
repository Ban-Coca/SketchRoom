import { useCallback, useRef, useEffect } from "react";
import type { Awareness } from "./presence";

export function useCursorPublisher(awareness: Awareness) {
    const latest = useRef<{ x: number; y: number} | null>(null)
    const frame = useRef<number | null>(null)
    const last = useRef<string>('')

    const flush = useCallback(() => {
        frame.current = null
        const key = latest.current ? `${latest.current.x},${latest.current.y}` : ''
        if(key === last.current) return
        last.current = key
        awareness.setLocalStateField('cursor', latest.current)
    }, [awareness])

    const move = useCallback((pos: { x: number; y: number }) => {
        latest.current = { x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 }
        if (frame.current === null) frame.current = requestAnimationFrame(flush)
    }, [flush])

    const hide = useCallback(() => {
        latest.current = null
        if (frame.current !== null) { cancelAnimationFrame(frame.current); frame.current = null }
        last.current = ''
        awareness.setLocalStateField('cursor', null)
    }, [awareness])

    useEffect(() => {
        const onVisibility = () => { if (document.visibilityState === 'hidden') hide() }
        window.addEventListener('blur', hide)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
        window.removeEventListener('blur', hide)
        document.removeEventListener('visibilitychange', onVisibility)
        if (frame.current !== null) cancelAnimationFrame(frame.current)
        }
    }, [hide])

    return { move, hide}
}