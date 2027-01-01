interface LayerOrderControlProps {
  canBringToFront: boolean
  canSendToBack: boolean
  onBringToFront: () => void
  onSendToBack: () => void
}

function LayerOrderControl({
  canBringToFront,
  canSendToBack,
  onBringToFront,
  onSendToBack,
}: LayerOrderControlProps) {
  return (
    <div className="layer-order-control" role="group" aria-label="Layer order">
      <span className="layer-order-label">Layer</span>
      <button
        type="button"
        className="layer-order-button"
        aria-label="Bring to front"
        title="Bring to front"
        disabled={!canBringToFront}
        onClick={onBringToFront}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 3v8m-3-3 3-3 3 3M4 14h12M6 17h8" />
        </svg>
      </button>
      <button
        type="button"
        className="layer-order-button"
        aria-label="Send to back"
        title="Send to back"
        disabled={!canSendToBack}
        onClick={onSendToBack}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 17V9m-3 3 3 3 3-3M4 6h12M6 3h8" />
        </svg>
      </button>
    </div>
  )
}

export default LayerOrderControl
