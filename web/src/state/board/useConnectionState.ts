import { useEffect, useState } from "react";
import type { WebsocketProvider } from "y-websocket";

export type ConnectionState = 'connecting' | 'syncing' | 'synced' | 'offline'

export function useConnectionState(provider: WebsocketProvider | null): ConnectionState {
    const [state, setState] = useState<ConnectionState>('connecting')

    useEffect(() => {
        if(!provider) return

        const update = () => {
            if (provider.synced) setState('synced')
            else if (provider.wsconnected) setState('syncing')
            else if (provider.wsconnecting) setState('connecting')
            else setState('offline')
        }

        update()
        provider.on('status', update)
        provider.on('sync', update)
        return () => {
            provider.off('status', update)
            provider.off('sync', update)
        }
    }, [provider])

    return state
}