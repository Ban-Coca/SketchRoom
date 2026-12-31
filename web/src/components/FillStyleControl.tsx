import { useEffect, useRef } from 'react'

interface FillStyleControlProps {
  value: string | null
  onChange: (value: string | null) => void
}

const DEFAULT_FILL = '#60a5fa'

function FillStyleControl({ value, onChange }: FillStyleControlProps) {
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
      colorInput.value = value ?? DEFAULT_FILL
    }
  }, [value])

  return (
    <div className="fill-style-control" aria-label="Shape fill">
      <label className="fill-style-label" htmlFor="shape-fill-color">Fill</label>
      <input
        ref={colorInputRef}
        id="shape-fill-color"
        className="fill-style-color"
        type="color"
        defaultValue={value ?? DEFAULT_FILL}
        aria-label="Fill color"
        title="Fill color"
      />
      <button
        type="button"
        className={`fill-style-none${value === null ? ' is-active' : ''}`}
        aria-pressed={value === null}
        onClick={() => onChange(null)}
      >
        No fill
      </button>
    </div>
  )
}

export default FillStyleControl
