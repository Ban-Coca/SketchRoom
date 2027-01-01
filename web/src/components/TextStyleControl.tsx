import type { TextAlignment } from '../state/type'

interface TextStyleControlProps {
  bold: boolean
  italic: boolean
  textAlign: TextAlignment
  onChange: (changes: { bold?: boolean; italic?: boolean; textAlign?: TextAlignment }) => void
}

function TextStyleControl({ bold, italic, textAlign, onChange }: TextStyleControlProps) {
  return (
    <div className="text-style-control" role="group" aria-label="Text style">
      <button
        type="button"
        className={`text-style-option text-style-bold${bold ? ' is-active' : ''}`}
        aria-label="Bold"
        aria-pressed={bold}
        onClick={() => onChange({ bold: !bold })}
      >
        B
      </button>
      <button
        type="button"
        className={`text-style-option text-style-italic${italic ? ' is-active' : ''}`}
        aria-label="Italic"
        aria-pressed={italic}
        onClick={() => onChange({ italic: !italic })}
      >
        I
      </button>
      <span className="text-style-divider" aria-hidden="true" />
      {(['left', 'center', 'right'] as const).map((alignment) => (
        <button
          key={alignment}
          type="button"
          className={`text-style-option${textAlign === alignment ? ' is-active' : ''}`}
          aria-label={`Align ${alignment}`}
          aria-pressed={textAlign === alignment}
          onClick={() => onChange({ textAlign: alignment })}
        >
          {alignment === 'left' ? 'L' : alignment === 'center' ? 'C' : 'R'}
        </button>
      ))}
    </div>
  )
}

export default TextStyleControl
