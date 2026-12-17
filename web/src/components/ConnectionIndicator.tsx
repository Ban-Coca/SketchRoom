import type { ConnectionState } from '../state/board/useConnectionState'

const labels: Record<ConnectionState, string> = {
  connecting: 'Connecting',
  syncing: 'Syncing',
  synced: 'Connected',
  offline: 'Offline',
}

export default function ConnectionIndicator({ state }: { state: ConnectionState }) {
  return (
    <span className={`connection-indicator connection-indicator--${state}`} role="status">
      <span className="connection-indicator__dot" aria-hidden="true" />
      {labels[state]}
    </span>
  )
}