import type { StrokeStyle } from '../state/type'

interface StrokeStyleControlProps {
  value: StrokeStyle
  onChange: (value: StrokeStyle) => void
}

function StrokeStyleControl({ value, onChange }: StrokeStyleControlProps) {
  return (
    <div className="stroke-style-control" role="group" aria-label="Stroke style">
      <span className="stroke-style-label">Style</span>
      {(['solid', 'dashed'] as const).map((style) => (
        <button
          key={style}
          type="button"
          className={`stroke-style-option${value === style ? ' is-active' : ''}`}
          aria-pressed={value === style}
          onClick={() => onChange(style)}
        >
          {style === 'solid' ? 'Solid' : 'Dashed'}
        </button>
      ))}
    </div>
  )
}

export default StrokeStyleControl
