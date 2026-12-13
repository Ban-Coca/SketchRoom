import { describe, expect, it } from 'vitest'

import { addShape, deleteShape, duplicateShape, updateShape } from '../src/state/shapes'
import type { BoardState, RectShape, TextShape } from '../src/state/type'

const initialState: BoardState = {
  shapes: {
    'rect-1': {
      id: 'rect-1',
      type: 'rect',
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      fill: '#ff0000',
    },
  },
  order: ['rect-1'],
}

describe('shape state helpers', () => {
  it('adds a shape to the map and draw order without mutating the state', () => {
    const shape: TextShape = {
      id: 'text-1',
      type: 'text',
      x: 30,
      y: 40,
      width: 200,
      height: 24,
      text: 'Hello',
      fontSize: 16,
      fill: '#000000',
    }

    const result = addShape(initialState, shape)

    expect(result.shapes['text-1']).toEqual(shape)
    expect(result.order).toEqual(['rect-1', 'text-1'])
    expect(initialState.shapes).not.toHaveProperty('text-1')
    expect(initialState.order).toEqual(['rect-1'])
  })

  it('updates a shape while preserving other state', () => {
    const changes: Partial<RectShape> = { x: 50, fill: '#00ff00' }

    const result = updateShape(initialState, 'rect-1', changes)

    expect(result.shapes['rect-1']).toEqual({
      ...initialState.shapes['rect-1'],
      ...changes,
    })
    expect(result.order).toBe(initialState.order)
    expect(initialState.shapes['rect-1'].x).toBe(10)
  })

  it('deletes a shape from the map and draw order without mutating the state', () => {
    const stateWithTwoShapes: BoardState = {
      shapes: {
        ...initialState.shapes,
        'text-1': {
          id: 'text-1',
          type: 'text',
          x: 30,
          y: 40,
          width: 200,
          height: 24,
          text: 'Hello',
          fontSize: 16,
          fill: '#000000',
        },
      },
      order: ['rect-1', 'text-1'],
    }

    const result = deleteShape(stateWithTwoShapes, 'rect-1')

    expect(result.shapes).not.toHaveProperty('rect-1')
    expect(result.order).toEqual(['text-1'])
    expect(stateWithTwoShapes.shapes).toHaveProperty('rect-1')
    expect(stateWithTwoShapes.order).toEqual(['rect-1', 'text-1'])
  })

  it('duplicates a shape with a fresh id, offset, and appended order without changing the original', () => {
    const result = duplicateShape(initialState, 'rect-1')

    if (!result.id) throw new Error('Expected a duplicate id')
    expect(result.id).not.toBe('rect-1')
    expect(result.state.shapes[result.id]).toEqual({
      ...initialState.shapes['rect-1'],
      id: result.id,
      x: 30,
      y: 40,
    })
    expect(result.state.order).toEqual(['rect-1', result.id])
    expect(initialState.shapes).toEqual({
      'rect-1': {
        id: 'rect-1',
        type: 'rect',
        x: 10,
        y: 20,
        width: 100,
        height: 50,
        fill: '#ff0000',
      },
    })
    expect(initialState.order).toEqual(['rect-1'])
  })

  it('copies points arrays when duplicating line shapes', () => {
    const lineState: BoardState = {
      shapes: {
        arrow: {
          id: 'arrow',
          type: 'arrow',
          x: 1,
          y: 2,
          points: [0, 0, 10, 10],
          stroke: '#000000',
          strokeWidth: 2,
        },
      },
      order: ['arrow'],
    }

    const result = duplicateShape(lineState, 'arrow')
    if (!result.id) throw new Error('Expected a duplicate id')
    const original = lineState.shapes.arrow
    const duplicate = result.state.shapes[result.id]

    expect(duplicate).toMatchObject({ type: 'arrow', points: [0, 0, 10, 10] })
    if (original.type !== 'arrow' || duplicate.type !== 'arrow') throw new Error('Expected arrow shapes')
    expect(duplicate.points).not.toBe(original.points)
  })

  it('returns the original state when the shape id does not exist', () => {
    const result = duplicateShape(initialState, 'missing')

    expect(result.state).toBe(initialState)
    expect(result.id).toBeNull()
  })
})
