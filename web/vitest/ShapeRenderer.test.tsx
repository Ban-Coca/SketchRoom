import { describe, expect, it, vi } from 'vitest'

import ShapeRenderer from '../src/components/ShapeRenderer'

const rectMock = vi.hoisted(() => vi.fn(() => null))
const ellipseMock = vi.hoisted(() => vi.fn(() => null))
const arrowMock = vi.hoisted(() => vi.fn(() => null))
const lineMock = vi.hoisted(() => vi.fn(() => null))
const textShapeViewMock = vi.hoisted(() => vi.fn(() => null))
const stickyShapeViewMock = vi.hoisted(() => vi.fn(() => null))

vi.mock('react-konva', () => ({
  Rect: rectMock,
  Ellipse: ellipseMock,
  Arrow: arrowMock,
  Line: lineMock,
}))

vi.mock('../src/components/TextShapeView', () => ({
  default: textShapeViewMock,
}))

vi.mock('../src/components/StickyShapeView', () => ({
  default: stickyShapeViewMock,
}))

const createProps = () => ({
  draggable: true,
  isEditing: false,
  onMove: vi.fn(),
  onStartEdit: vi.fn(),
  onStopEdit: vi.fn(),
  onTextChange: vi.fn(),
  onSelect: vi.fn(),
  onResize: vi.fn(),
  onResizeStart: vi.fn(),
  isSelected: false,
})

describe('ShapeRenderer', () => {
  it('renders a selected rectangle and reports drag and resize changes', () => {
    const props = { ...createProps(), isSelected: true }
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
      stroke: '#3b82f6',
      strokeWidth: 2,
      draggable: true,
    })

    element?.props.onMouseDown()
    expect(props.onSelect).toHaveBeenCalledWith('rect-1')

    element?.props.onDragEnd({
      target: {
        x: () => 35,
        y: () => 45,
      },
    })

    expect(props.onMove).toHaveBeenCalledWith('rect-1', 35, 45)

    const target = {
      x: () => 35,
      y: () => 45,
      width: () => 100,
      height: () => 50,
      scaleX: vi.fn(() => 1.5),
      scaleY: vi.fn(() => 2),
    }

    element?.props.onTransformEnd({ target })

    expect(target.scaleX).toHaveBeenLastCalledWith(1)
    expect(target.scaleY).toHaveBeenLastCalledWith(1)
    expect(props.onResize).toHaveBeenCalledWith('rect-1', {
      x: 35,
      y: 45,
      width: 150,
      height: 100,
    })
  })

  it('renders a rectangle with no fill while preserving its transparent hit area', () => {
    const element = ShapeRenderer({
      ...createProps(),
      shape: {
        id: 'rect-no-fill',
        type: 'rect',
        x: 10,
        y: 20,
        width: 100,
        height: 50,
        fill: null,
      },
    })

    expect(element?.props.fill).toBe('rgba(0, 0, 0, 0)')
  })

  it('renders a selected rectangle with its chosen stroke color', () => {
    const element = ShapeRenderer({
      ...createProps(),
      isSelected: true,
      stylePreview: { fill: '#abcdef', stroke: '#654321', strokeWidth: 6, opacity: 45 },
      shape: {
        id: 'rect-stroke',
        type: 'rect',
        x: 10,
        y: 20,
        width: 100,
        height: 50,
        fill: '#ff0000',
        stroke: '#123456',
      },
    })

    expect(element?.props.fill).toBe('#abcdef')
    expect(element?.props.stroke).toBe('#654321')
    expect(element?.props.strokeWidth).toBe(6)
    expect(element?.props.opacity).toBe(0.45)
  })

  it('renders a shape with its chosen stroke width', () => {
    const element = ShapeRenderer({
      ...createProps(),
      shape: {
        id: 'rect-stroke-width',
        type: 'rect',
        x: 10,
        y: 20,
        width: 100,
        height: 50,
        fill: '#ff0000',
        stroke: '#123456',
        strokeWidth: 7,
      },
    })

    expect(element?.props.strokeWidth).toBe(7)
  })

  it('renders opacity previews for arrows and free-draw', () => {
    const arrow = ShapeRenderer({
      ...createProps(),
      shape: {
        id: 'arrow-opacity',
        type: 'arrow',
        x: 0,
        y: 0,
        points: [0, 0, 50, 20],
        stroke: '#123456',
        strokeWidth: 3,
      },
      stylePreview: { opacity: 35 },
    })
    const freeDraw = ShapeRenderer({
      ...createProps(),
      shape: {
        id: 'free-opacity',
        type: 'freedraw',
        x: 0,
        y: 0,
        points: [0, 0, 50, 20],
        stroke: '#123456',
        strokeWidth: 3,
      },
      stylePreview: { opacity: 70 },
    })

    expect(arrow?.props.opacity).toBe(0.35)
    expect(freeDraw?.props.opacity).toBe(0.7)
  })

  it('renders a dashed closed shape', () => {
    const element = ShapeRenderer({
      ...createProps(),
      shape: {
        id: 'rect-dashed',
        type: 'rect',
        x: 10,
        y: 20,
        width: 100,
        height: 50,
        fill: '#ff0000',
        stroke: '#123456',
        strokeStyle: 'dashed',
      },
    })

    expect(element?.props.dash).toEqual([8, 4])
  })

  it('renders an ellipse using center coordinates and reports top-left drag and resize changes', () => {
    const props = { ...createProps(), isSelected: true }
    const shape = {
      id: 'ellipse-1',
      type: 'ellipse' as const,
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      fill: '#00ff00',
    }

    const element = ShapeRenderer({ ...props, shape })

    expect(element?.type).toBe(ellipseMock)
    expect(element?.props).toMatchObject({
      x: 60,
      y: 45,
      radiusX: 50,
      radiusY: 25,
      fill: '#00ff00',
      stroke: '#3b82f6',
      strokeWidth: 2,
      draggable: true,
    })

    element?.props.onMouseDown()
    expect(props.onSelect).toHaveBeenCalledWith('ellipse-1')

    element?.props.onDragEnd({
      target: {
        x: () => 90,
        y: () => 70,
        width: () => 100,
        height: () => 50,
      },
    })
    expect(props.onMove).toHaveBeenCalledWith('ellipse-1', 40, 45)

    const target = {
      x: () => 90,
      y: () => 70,
      width: () => 100,
      height: () => 50,
      scaleX: vi.fn(() => 1.5),
      scaleY: vi.fn(() => 2),
    }

    element?.props.onTransformEnd({ target })

    expect(target.scaleX).toHaveBeenLastCalledWith(1)
    expect(target.scaleY).toHaveBeenLastCalledWith(1)
    expect(props.onResize).toHaveBeenCalledWith('ellipse-1', {
      x: 15,
      y: 20,
      width: 150,
      height: 100,
    })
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
      fontColor: '#123456',
    }

    const element = ShapeRenderer({
      ...props,
      shape,
      stylePreview: { fontColor: '#abcdef', fontSize: 28 },
      isEditing: true,
      isSelected: true,
    })

    expect(element?.type).toBe(textShapeViewMock)
    expect(element?.props).toMatchObject({
      shape,
      stylePreview: { fontColor: '#abcdef', fontSize: 28 },
      isEditing: true,
      draggable: true,
      onStartEdit: props.onStartEdit,
      onStopEdit: props.onStopEdit,
      onTextChange: props.onTextChange,
      onMove: props.onMove,
      onSelect: props.onSelect,
      onResize: props.onResize,
    })
  })

  it('passes resize handlers to sticky notes', () => {
    const props = createProps()
    const shape = {
      id: 'sticky-1',
      type: 'sticky' as const,
      x: 30,
      y: 40,
      width: 200,
      height: 100,
      text: 'Note',
      fontSize: 16,
      fill: '#fde68a',
      fontColor: '#123456',
    }

    const element = ShapeRenderer({ ...props, shape })

    expect(element?.type).toBe(stickyShapeViewMock)
    expect(element?.props.onResizeStart).toBe(props.onResizeStart)
    expect(element?.props.onResize).toBe(props.onResize)
  })

  it('renders arrows with a visible shaft and reports selection', () => {
    const props = createProps()
    const shape = {
      id: 'arrow-1',
      type: 'arrow' as const,
      x: 10,
      y: 20,
      points: [0, 0, 80, 40],
      stroke: '#60a5fa',
      strokeWidth: 3,
      strokeStyle: 'dashed',
    }

    const element = ShapeRenderer({ ...props, shape })

    expect(element?.type).toBe(arrowMock)
    expect(element?.props).toMatchObject({
      x: 10,
      y: 20,
      points: [0, 0, 80, 40],
      fill: '#60a5fa',
      stroke: '#60a5fa',
      strokeWidth: 3,
      dash: [8, 4],
    })

    element?.props.onMouseDown()
    expect(props.onSelect).toHaveBeenCalledWith('arrow-1')
  })

  it('renders free-draw strokes with the selected dash style', () => {
    const shape = {
      id: 'free-dashed',
      type: 'freedraw' as const,
      x: 10,
      y: 20,
      points: [0, 0, 30, 20],
      stroke: '#123456',
      strokeWidth: 3,
      strokeStyle: 'dashed' as const,
    }

    const element = ShapeRenderer({ ...createProps(), shape })

    expect(element?.type).toBe(lineMock)
    expect(element?.props.dash).toEqual([8, 4])
  })

  it.each([
    ['triangle', [50, 0, 100, 60, 0, 60]],
    ['diamond', [50, 0, 100, 30, 50, 60, 0, 30]],
  ] as const)('renders and resizes a %s', (type, points) => {
    const props = { ...createProps(), isSelected: true }
    const shape = {
      id: `${type}-1`,
      type,
      x: 10,
      y: 20,
      width: 100,
      height: 60,
      fill: '#60a5fa',
    } as const

    const element = ShapeRenderer({ ...props, shape })

    expect(element?.type).toBe(lineMock)
    expect(element?.props).toMatchObject({
      x: 10,
      y: 20,
      points,
      closed: true,
      fill: '#60a5fa',
      stroke: '#3b82f6',
      draggable: true,
    })

    const target = {
      x: () => 15,
      y: () => 25,
      width: () => 100,
      height: () => 60,
      scaleX: vi.fn(() => 1.5),
      scaleY: vi.fn(() => 2),
    }

    element?.props.onTransformEnd({ target })

    expect(target.scaleX).toHaveBeenLastCalledWith(1)
    expect(target.scaleY).toHaveBeenLastCalledWith(1)
    expect(props.onResize).toHaveBeenCalledWith(`${type}-1`, {
      x: 15,
      y: 25,
      width: 150,
      height: 120,
    })
  })
})
