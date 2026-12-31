import { useEffect, useRef } from 'react'

interface ShapeColorControlProps {
  id: 'fill' | 'stroke'
  label: 'Fill' | 'Stroke'
  value: string | null
  defaultColor: string
  noneLabel?: string
  onChange: (value: string | null) => void
}

function ShapeColorControl({
  id,
  label,
  value,
  defaultColor,
  noneLabel,
  onChange,
}: ShapeColorControlProps) {
  const colorInputRef = useRef<HTMLInputElement | null>(null)
  const pendingColorRef = useRef<string | null>(null)
  const lastCommittedColorRef = useRef<string | null>(null)
  const valueRef = useRef(value)

  useEffect(() => {
    valueRef.current = value
    const colorInput = colorInputRef.current
    if (!colorInput) return

    const recordColor = () => {
      pendingColorRef.current = colorInput.value
      lastCommittedColorRef.current = null
    }
    const commitColor = () => {
      const color = pendingColorRef.current ?? colorInput.value
      pendingColorRef.current = null
      if (color === valueRef.current || color === lastCommittedColorRef.current) return

      lastCommittedColorRef.current = color
      onChange(color)
    }

    colorInput.addEventListener('input', recordColor)
    colorInput.addEventListener('change', commitColor)
    colorInput.addEventListener('blur', commitColor)
    return () => {
      colorInput.removeEventListener('input', recordColor)
      colorInput.removeEventListener('change', commitColor)
      colorInput.removeEventListener('blur', commitColor)
    }
  }, [onChange, value])

  useEffect(() => {
    const colorInput = colorInputRef.current
    if (colorInput && pendingColorRef.current === null) {
      colorInput.value = value ?? defaultColor
    }
  }, [defaultColor, value])

  return (
    <div className="shape-color-control" aria-label={`Shape ${label.toLowerCase()}`}>
      <label className="shape-color-label" htmlFor={`shape-${id}-color`}>{label}</label>
      <input
        ref={colorInputRef}
        id={`shape-${id}-color`}
        className="shape-color-input"
        type="color"
        defaultValue={value ?? defaultColor}
        aria-label={`${label} color`}
        title={`${label} color`}
      />
      {noneLabel && (
        <button
          type="button"
          className={`shape-color-none${value === null ? ' is-active' : ''}`}
          aria-pressed={value === null}
          onClick={() => onChange(null)}
        >
          {noneLabel}
        </button>
      )}
    </div>
  )
}

export default ShapeColorControl
