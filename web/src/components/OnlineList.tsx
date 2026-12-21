import type { Peer } from '../state/presence'

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = Array.from(parts[0] ?? '?')[0] ?? '?'
  const second = parts.length > 1 ? (Array.from(parts[1])[0] ?? '') : ''
  return (first + second).toUpperCase()
}

const MAX_SHOWN = 5

export default function OnlineList({ peers }: { peers: Peer[] }) {
  const shown = peers.slice(0, MAX_SHOWN)
  const hidden = peers.slice(MAX_SHOWN)
  return (
    <div className="online-list" role="list" aria-label={`${peers.length} online`}>
      {shown.map((p) => (
        <span key={p.id} role="listitem" className="avatar"
              style={{ backgroundColor: p.color }}
              title={p.isMe ? `${p.name} (you)` : p.name}>
          {initials(p.name)}
        </span>
      ))}
      {hidden.length > 0 && (
        <span role="listitem" className="avatar avatar-more"
              title={hidden.map((p) => p.name).join(', ')}>
          +{hidden.length}
        </span>
      )}
      <span className="online-count">{peers.length} online</span>
    </div>
  )
}