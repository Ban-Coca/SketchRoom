export function getFontStyle(bold?: boolean, italic?: boolean): string {
  if (bold && italic) return 'bold italic'
  if (bold) return 'bold'
  if (italic) return 'italic'
  return 'normal'
}
