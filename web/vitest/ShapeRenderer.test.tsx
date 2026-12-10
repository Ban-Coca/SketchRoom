import { describe, expect, it, vi } from 'vitest'

import ShapeRenderer from '../src/components/ShapeRenderer'

const rectMock = vi.hoisted(() => vi.fn(() => null))
const textShapeViewMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('react-konva', () => ({
  Rect: rectMock,
}))

vi.mock('../src/components/TextShapeView', () => ({
  default: textShapeViewMock,
}))

const createProps = () => ({
  draggable: true,
  isEditing: false,
  onMove: vi.fn(),
  onStartEdit: vi.fn(),
  onStopEdit: vi.fn(),
  onTextChange: vi.fn(),
  onSelect: vi.fn(),
  isSelected: false,
})

describe('ShapeRenderer', () => {
  it('renders a rectangle and reports its drag position', () => {
    const props = createProps()
    const shape = {
      id: 'rect-1',
      type: 'rect' as const,
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      fill: '#ff0000',
    }

    const element = ShapeRenderer({ ...props, shape })

    expect(element?.type).toBe(rectMock)
    expect(element?.props).toMatchObject({
      height: 50,
      width: 100,
      x: 10,
      y: 20,
      fill: '#ff0000',
      draggable: true,
    })

    element?.props.onDragEnd({
      target: {
        x: () => 35,
        y: () => 45,
      },
    })

    expect(props.onMove).toHaveBeenCalledWith('rect-1', 35, 45)
  })

  it('delegates text shapes to TextShapeView', () => {
    const props = createProps()
    const shape = {
      id: 'text-1',
      type: 'text' as const,
      x: 30,
      y: 40,
      width: 200,
      height: 24,
      text: 'Hello',
      fontSize: 16,
      fill: '#000000',
    }

    const element = ShapeRenderer({
      ...props,
      shape,
      isEditing: true,
      isSelected: true,
    })

    expect(element?.type).toBe(textShapeViewMock)
    expect(element?.props).toMatchObject({
      shape,
      isEditing: true,
      isSelected: true,
      draggable: true,
      onStartEdit: props.onStartEdit,
      onStopEdit: props.onStopEdit,
      onTextChange: props.onTextChange,
      onMove: props.onMove,
      onSelect: props.onSelect,
    })
  })
})
