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
        title="Bold"
        aria-pressed={bold}
        onClick={() => onChange({ bold: !bold })}
      >
        B
      </button>
      <button
        type="button"
        className={`text-style-option text-style-italic${italic ? ' is-active' : ''}`}
        aria-label="Italic"
        title="Italic"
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
          className={`text-style-option text-style-align${textAlign === alignment ? ' is-active' : ''}`}
          aria-label={`Align ${alignment}`}
          title={`Align ${alignment}`}
          aria-pressed={textAlign === alignment}
          onClick={() => onChange({ textAlign: alignment })}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            {alignment === 'left' && <path d="M4 5h12M4 8.5h8M4 12h12M4 15.5h8" />}
            {alignment === 'center' && <path d="M4 5h12M6 8.5h8M4 12h12M6 15.5h8" />}
            {alignment === 'right' && <path d="M4 5h12M8 8.5h8M4 12h12M8 15.5h8" />}
          </svg>
        </button>
      ))}
    </div>
  )
}

export default TextStyleControl
