import { useRef, useState } from 'react'

interface StrokeWidthControlProps {
  value: number
  onCommit: (value: number) => void
}

function StrokeWidthControl({ value, onCommit }: StrokeWidthControlProps) {
  const [draftValue, setDraftValue] = useState(value)
  const draftValueRef = useRef(value)
  const lastCommittedValueRef = useRef(value)

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const nextValue = Number(event.currentTarget.value)
    draftValueRef.current = nextValue
    setDraftValue(nextValue)
  }

  function commitDraft() {
    const nextValue = draftValueRef.current
    if (nextValue === lastCommittedValueRef.current) return

    lastCommittedValueRef.current = nextValue
    onCommit(nextValue)
  }

  return (
    <div className="stroke-width-control">
      <div className="stroke-width-heading">
        <label className="stroke-width-label" htmlFor="shape-stroke-width">Stroke width</label>
        <output className="stroke-width-value" htmlFor="shape-stroke-width">{draftValue}px</output>
      </div>
      <input
        id="shape-stroke-width"
        className="stroke-width-input"
        type="range"
        min="1"
        max="20"
        step="1"
        value={draftValue}
        aria-label="Stroke width"
        aria-valuetext={`${draftValue} pixels`}
        onChange={handleChange}
        onPointerUp={commitDraft}
        onPointerCancel={commitDraft}
        onKeyUp={commitDraft}
        onBlur={commitDraft}
      />
    </div>
  )
}

export default StrokeWidthControl
