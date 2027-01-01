import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'

interface ShapeRangeControlProps {
  id: string
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit: string
  onCommit: (value: number) => void
  onPreview: (value: number | null) => void
}

function ShapeRangeControl({ id, label, value, min, max, step = 1, unit, onCommit, onPreview }: ShapeRangeControlProps) {
  const [draftValue, setDraftValue] = useState(value)
  const draftValueRef = useRef(value)
  const lastCommittedValueRef = useRef(value)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextValue = Number(event.currentTarget.value)
    draftValueRef.current = nextValue
    setDraftValue(nextValue)
    onPreview(nextValue)
  }

  function commitDraft() {
    const nextValue = draftValueRef.current
    if (nextValue === lastCommittedValueRef.current) {
      onPreview(null)
      return
    }

    lastCommittedValueRef.current = nextValue
    onCommit(nextValue)
  }

  return (
    <div className="shape-range-control">
      <div className="shape-range-heading">
        <label className="shape-range-label" htmlFor={`shape-${id}`}>{label}</label>
        <output className="shape-range-value" htmlFor={`shape-${id}`}>{draftValue}{unit}</output>
      </div>
      <input
        id={`shape-${id}`}
        className="shape-range-input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={draftValue}
        aria-label={label}
        aria-valuetext={`${draftValue} ${unit}`}
        onChange={handleChange}
        onPointerUp={commitDraft}
        onPointerCancel={commitDraft}
        onKeyUp={commitDraft}
        onBlur={commitDraft}
      />
    </div>
  )
}

export default ShapeRangeControl
