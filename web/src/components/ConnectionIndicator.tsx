import type { ConnectionState } from '../state/board/useConnectionState'

const statusDetails: Record<ConnectionState, string> = {
  connecting: 'Connecting to the board',
  syncing: 'Syncing board changes',
  synced: 'Connected and up to date',
  offline: 'Offline - changes may not sync',
}

export default function ConnectionIndicator({ state }: { state: ConnectionState }) {
  const status = statusDetails[state]

  return (
    <span
      className={`connection-indicator connection-indicator--${state}`}
      role="status"
      aria-label={status}
      title={status}
      style={{ width: 24, height: 24, flex: '0 0 24px', justifyContent: 'center' }}
    >
      <span className="connection-indicator__dot" aria-hidden="true" />
    </span>
  )
}