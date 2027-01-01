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
      <button
        type="button"
        className="layer-order-button"
        aria-label="Bring to front"
        title="Bring to front"
        disabled={!canBringToFront}
        onClick={onBringToFront}
      >
        Front
      </button>
      <button
        type="button"
        className="layer-order-button"
        aria-label="Send to back"
        title="Send to back"
        disabled={!canSendToBack}
        onClick={onSendToBack}
      >
        Back
      </button>
    </div>
  )
}

export default LayerOrderControl
