import { describe, expect, it } from 'vitest'

import { getShortcutForTool, getToolForShortcut } from '../src/state/toolShortcuts'

describe('tool keyboard shortcuts', () => {
  it.each([
    ['v', 'select'],
    ['r', 'rect'],
    ['o', 'ellipse'],
    ['g', 'triangle'],
    ['d', 'diamond'],
    ['a', 'arrow'],
    ['p', 'freedraw'],
    ['t', 'text'],
    ['n', 'sticky'],
  ] as const)('maps %s to %s and back', (key, tool) => {
    expect(getToolForShortcut(key)).toBe(tool)
    expect(getToolForShortcut(key.toUpperCase())).toBe(tool)
    expect(getShortcutForTool(tool)).toBe(key)
  })

  it('does not map unrelated keys', () => {
    expect(getToolForShortcut('x')).toBeUndefined()
  })
})
