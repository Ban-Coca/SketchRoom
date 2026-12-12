import type { Tool } from './type'

const shortcuts = [
  { tool: 'select', key: 'v' },
  { tool: 'rect', key: 'r' },
  { tool: 'ellipse', key: 'o' },
  { tool: 'triangle', key: 'g' },
  { tool: 'diamond', key: 'd' },
  { tool: 'arrow', key: 'a' },
  { tool: 'freedraw', key: 'p' },
  { tool: 'text', key: 't' },
  { tool: 'sticky', key: 'n' },
] as const satisfies readonly { tool: Tool; key: string }[]

export function getToolForShortcut(key: string): Tool | undefined {
  return shortcuts.find((shortcut) => shortcut.key === key.toLowerCase())?.tool
}

export function getShortcutForTool(tool: Tool): string | undefined {
  return shortcuts.find((shortcut) => shortcut.tool === tool)?.key
}
