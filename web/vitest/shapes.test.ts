import { describe, expect, it } from 'vitest'

import { addShape, deleteShape, updateShape } from '../src/state/shapes'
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
})
