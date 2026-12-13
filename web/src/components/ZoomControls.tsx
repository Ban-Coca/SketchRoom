import { IconZoomIn, IconZoomOut } from '@tabler/icons-react'

interface ZoomControlsProps {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
}

const buttonStyle: React.CSSProperties = {
  display: 'grid',
  width: 32,
  height: 32,
  placeItems: 'center',
  padding: 0,
  border: 0,
  borderRadius: 6,
  color: '#d8dbe5',
  background: 'transparent',
  cursor: 'pointer',
}

function ZoomControls({ zoom, onZoomIn, onZoomOut, onReset }: ZoomControlsProps) {
  return (
    <div
      role="group"
      aria-label="Canvas zoom controls"
      style={{
        position: 'absolute',
        bottom: 16,
        left: 16,
        zIndex: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: 4,
        border: '1px solid #343743',
        borderRadius: 10,
        background: 'rgb(29 32 42 / 94%)',
        boxShadow: '0 4px 14px rgb(0 0 0 / 24%)',
      }}
    >
      <button
        type="button"
        aria-label="Zoom out"
        title="Zoom out"
        onClick={onZoomOut}
        style={buttonStyle}
      >
        <IconZoomOut size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Reset zoom to 100%"
        title="Reset zoom to 100%"
        onClick={onReset}
        style={{
          ...buttonStyle,
          width: 52,
          fontSize: 12,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        type="button"
        aria-label="Zoom in"
        title="Zoom in"
        onClick={onZoomIn}
        style={buttonStyle}
      >
        <IconZoomIn size={18} aria-hidden="true" />
      </button>
    </div>
  )
}

export default ZoomControls
