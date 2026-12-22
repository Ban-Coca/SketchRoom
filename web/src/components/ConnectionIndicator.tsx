import type { ConnectionState } from '../state/board'

const statusDetails: Record<ConnectionState, { text: string; hint: string }> = {
  connecting: { text: 'Connecting…', hint: 'Connecting to the server' },
  syncing: { text: 'Syncing…',   hint: 'Catching up with the server' },
  synced: { text: 'Synced',     hint: 'All changes are shared' },
  offline: { text: 'Offline',    hint: 'Offline. Your changes are saved on this device and will sync when you reconnect.' },
}

export default function ConnectionIndicator({ state }: { state: ConnectionState }) {
  const status = statusDetails[state]

  return (
    <span
      className={`connection-indicator connection-indicator--${state}`}
      role="status"
      aria-label={`${status.text}. ${status.hint}`}
      title={status.text}
      style={{ width: 24, height: 24, flex: '0 0 24px', justifyContent: 'center' }}
    >
      <span className="connection-indicator__dot" aria-hidden="true" />
    </span>
  )
}