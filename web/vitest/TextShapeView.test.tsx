import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import TextShapeView from '../src/components/TextShapeView'
import StickyShapeView from '../src/components/StickyShapeView'

const textMock = vi.hoisted(() => vi.fn<(props: { fill?: string }) => null>(() => null))
const groupMock = vi.hoisted(() => vi.fn((props: { children?: import('react').ReactNode }) => props.children))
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
      fill: '#123456',
      fontSize: 16,
      fontStyle: 'bold italic',
      align: 'center',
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
      fill: '#654321',
      fontSize: 16,
      fontStyle: 'bold',
      align: 'right',
    })
  })
})
