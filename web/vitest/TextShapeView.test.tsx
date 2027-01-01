import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import TextShapeView from '../src/components/TextShapeView'
import StickyShapeView from '../src/components/StickyShapeView'

const textMock = vi.hoisted(() => vi.fn<(props: { fill?: string }) => null>(() => null))
const groupMock = vi.hoisted(() => vi.fn((props: { children?: import('react').ReactNode; opacity?: number }) => props.children))
const rectMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('react-konva', () => ({
  Rect: rectMock,
  Text: textMock,
  Group: groupMock,
}))

vi.mock('../src/components/TextEditor', () => ({
  default: vi.fn(() => null),
}))

describe('shape font colors', () => {
  it('uses the explicit font color for text shapes', () => {
    textMock.mockClear()
    renderToStaticMarkup(createElement(TextShapeView, {
      shape: {
        id: 'text-1',
        type: 'text',
        x: 0,
        y: 0,
        width: 100,
        height: 24,
        text: 'Hello',
        fontSize: 16,
        fill: '#ffffff',
        fontColor: '#123456',
        bold: true,
        italic: true,
        textAlign: 'center',
      },
      stylePreview: { fontColor: '#abcdef', fontSize: 24, opacity: 35 },
      isEditing: false,
      draggable: false,
      onStartEdit: vi.fn(),
      onStopEdit: vi.fn(),
      onTextChange: vi.fn(),
      onMove: vi.fn(),
      onSelect: vi.fn(),
      onResize: vi.fn(),
    }))

    expect(textMock.mock.calls[0][0]).toMatchObject({
      fill: '#abcdef',
      fontSize: 24,
      fontStyle: 'bold italic',
      align: 'center',
      opacity: 0.35,
    })
    expect(rectMock).not.toHaveBeenCalled()
  })

  it('uses the explicit font color for sticky-note text', () => {
    textMock.mockClear()
    renderToStaticMarkup(createElement(StickyShapeView, {
      shape: {
        id: 'sticky-1',
        type: 'sticky',
        x: 0,
        y: 0,
        width: 120,
        height: 100,
        text: 'Note',
        fontSize: 16,
        fill: '#fde68a',
        fontColor: '#654321',
        bold: true,
        textAlign: 'right',
      },
      stylePreview: { fontColor: '#abcdef', fontSize: 24, opacity: 60 },
      isEditing: false,
      draggable: false,
      onStartEdit: vi.fn(),
      onStopEdit: vi.fn(),
      onTextChange: vi.fn(),
      onMove: vi.fn(),
      onSelect: vi.fn(),
      onResizeStart: vi.fn(),
      onResize: vi.fn(),
    }))

    expect(textMock.mock.calls[0][0]).toMatchObject({
      fill: '#abcdef',
      fontSize: 24,
      fontStyle: 'bold',
      align: 'right',
    })
    expect(groupMock.mock.calls[0][0].opacity).toBe(0.6)
  })
})
