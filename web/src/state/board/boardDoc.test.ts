import { describe, it, expect } from 'vitest'
import * as Y from 'yjs'
import {
  createBoardDoc,
  addShape,
  updateShape,
  deleteShape,
  bringToFront,
  sendToBack,
  bringForward,
  sendBackward,
  toBoardState,
  LOCAL,
} from './boardDoc'
import type { Shape } from '../type'

function sync(a: Y.Doc, b: Y.Doc) {
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a, Y.encodeStateVector(b)))
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b, Y.encodeStateVector(a)))
}

const rect = { id: 'r1', type: 'rect', x: 0, y: 0, width: 100, height: 50, fill: 'red' } as const

function twoBoards() {
  const a = createBoardDoc()
  const b = createBoardDoc()
  return { a, b, sync: () => sync(a.doc, b.doc) }
}

describe('boardDoc', () => {
  it('syncs every shape field, including free-draw points', () => {
    const { a, b, sync } = twoBoards()
    const shape: Shape = {
      id: 'free1',
      type: 'freedraw',
      x: 12,
      y: 24,
      points: [12, 24, 18, 30, 42, 51],
      stroke: '#123456',
      strokeWidth: 3,
    }

    addShape(a, shape)
    sync()

    expect(toBoardState(b).shapes.free1).toEqual(shape)
  })

  it('reuses unchanged shape objects, including equal points arrays', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    const pointsShape: Shape = {
      id: 'free1',
      type: 'freedraw',
      x: 12,
      y: 24,
      points: [12, 24, 18, 30],
      stroke: '#123456',
      strokeWidth: 3,
    }
    addShape(a, pointsShape)
    const previous = toBoardState(a)

    updateShape(a, 'r1', { fill: 'blue' })
    updateShape(a, 'free1', { points: [...pointsShape.points] })

    const next = toBoardState(a, previous)
    expect(next.shapes.r1).not.toBe(previous.shapes.r1)
    expect(next.shapes.free1).toBe(previous.shapes.free1)
  })

  it('updates only supplied fields, ignores id and type, and ignores unknown ids', () => {
    const { a } = twoBoards()
    addShape(a, rect)

    updateShape(a, 'r1', { x: 25, fill: 'blue', id: 'changed', type: 'ellipse' })
    updateShape(a, 'missing', { x: 99 })

    expect(toBoardState(a).shapes.r1).toEqual({ ...rect, x: 25, fill: 'blue' })
    expect(toBoardState(a).shapes.missing).toBeUndefined()
  })

  it('preserves concurrent edits to different fields', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    updateShape(a, 'r1', { x: 40 })
    updateShape(b, 'r1', { fill: 'green' })
    sync()

    const expected = { ...rect, x: 40, fill: 'green' }
    expect(toBoardState(a).shapes.r1).toEqual(expected)
    expect(toBoardState(b).shapes.r1).toEqual(expected)
  })

  it('converges when both boards concurrently edit the same field', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    updateShape(a, 'r1', { x: 40 })
    updateShape(b, 'r1', { x: 80 })
    sync()

    expect(toBoardState(a).shapes.r1.x).toBe(toBoardState(b).shapes.r1.x)
  })

  it('lets a delete beat a concurrent edit', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    deleteShape(a, 'r1')
    updateShape(b, 'r1', { x: 40 })
    sync()

    expect(toBoardState(a).shapes.r1).toBeUndefined()
    expect(toBoardState(b).shapes.r1).toBeUndefined()
  })

  it('removes every occurrence of a deleted id from order', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    a.order.push(['r1'])

    deleteShape(a, 'r1')

    expect(a.order.toArray()).not.toContain('r1')
  })

  it('moves shapes through the layer order', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    addShape(a, { ...rect, id: 'r2' })
    addShape(a, { ...rect, id: 'r3' })

    bringToFront(a, 'r1')
    expect(toBoardState(a).order).toEqual(['r2', 'r3', 'r1'])

    sendToBack(a, 'r1')
    expect(toBoardState(a).order).toEqual(['r1', 'r2', 'r3'])

    bringForward(a, 'r1')
    expect(toBoardState(a).order).toEqual(['r2', 'r1', 'r3'])

    sendBackward(a, 'r1')
    expect(toBoardState(a).order).toEqual(['r1', 'r2', 'r3'])
  })

  it('removes duplicate occurrences when moving a shape', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    addShape(a, { ...rect, id: 'r2' })
    a.order.push(['r1'])

    bringToFront(a, 'r1')

    expect(toBoardState(a).order).toEqual(['r2', 'r1'])
    expect(a.order.toArray()).toEqual(['r2', 'r1'])
  })

  it('syncs layer ordering changes between documents', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    addShape(a, { ...rect, id: 'r2' })
    addShape(a, { ...rect, id: 'r3' })
    sync()

    bringForward(a, 'r1')
    sync()

    expect(toBoardState(a).order).toEqual(['r2', 'r1', 'r3'])
    expect(toBoardState(b).order).toEqual(toBoardState(a).order)
  })

  it('undoes and redoes front and back ordering actions', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    addShape(a, { ...rect, id: 'r2' })
    addShape(a, { ...rect, id: 'r3' })
    sync()
    const originalOrder = ['r1', 'r2', 'r3']

    bringToFront(a, 'r1')
    sync()
    expect(toBoardState(a).order).toEqual(['r2', 'r3', 'r1'])
    expect(toBoardState(b).order).toEqual(['r2', 'r3', 'r1'])
    a.undoManager.undo()
    sync()
    expect(toBoardState(a).order).toEqual(originalOrder)
    expect(toBoardState(b).order).toEqual(originalOrder)
    a.undoManager.redo()
    sync()
    expect(toBoardState(a).order).toEqual(['r2', 'r3', 'r1'])
    expect(toBoardState(b).order).toEqual(['r2', 'r3', 'r1'])

    sendToBack(a, 'r1')
    sync()
    expect(toBoardState(a).order).toEqual(originalOrder)
    expect(toBoardState(b).order).toEqual(originalOrder)
    a.undoManager.undo()
    sync()
    expect(toBoardState(a).order).toEqual(['r2', 'r3', 'r1'])
    expect(toBoardState(b).order).toEqual(['r2', 'r3', 'r1'])
  })

  it('uses LOCAL as the origin for layer-order transactions', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    addShape(a, { ...rect, id: 'r2' })
    const origins: unknown[] = []
    a.doc.on('afterTransaction', transaction => origins.push(transaction.origin))

    bringToFront(a, 'r1')

    expect(origins).toEqual([LOCAL])
  })

  it('does not write when a shape is already at its target position', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    addShape(a, { ...rect, id: 'r2' })
    let updateCount = 0
    const onUpdate = () => updateCount++
    a.doc.on('update', onUpdate)

    bringToFront(a, 'r2')
    sendToBack(a, 'r1')
    bringForward(a, 'r2')
    sendBackward(a, 'r1')

    a.doc.off('update', onUpdate)
    expect(updateCount).toBe(0)
  })

  it('cleans duplicate and ghost ids from order and appends unordered shapes', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    addShape(a, { ...rect, id: 'r2' })
    a.order.delete(0, a.order.length)
    a.order.push(['r1', 'r1', 'ghost'])

    expect(toBoardState(a).order).toEqual(['r1', 'r2'])
    expect(new Set(toBoardState(a).order).size).toBe(toBoardState(a).order.length)
    expect(toBoardState(a).order).not.toContain('ghost')
  })

  it('does not write an update for a no-op field change', () => {
    const { a } = twoBoards()
    addShape(a, rect)
    let updateCount = 0
    const onUpdate = () => updateCount++
    a.doc.on('update', onUpdate)

    updateShape(a, 'r1', { x: rect.x })

    a.doc.off('update', onUpdate)
    expect(updateCount).toBe(0)
  })

  it('uses LOCAL as the origin for add, update, and delete transactions', () => {
    const { a } = twoBoards()
    const origins: unknown[] = []
    a.doc.on('afterTransaction', transaction => origins.push(transaction.origin))

    addShape(a, rect)
    updateShape(a, 'r1', { x: 10 })
    deleteShape(a, 'r1')

    expect(origins).toEqual([LOCAL, LOCAL, LOCAL])
  })

  it('converges concurrent adds with both ids in the same order', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    addShape(b, { ...rect, id: 'r2' })
    sync()

    const orderA = toBoardState(a).order
    const orderB = toBoardState(b).order
    expect(orderA).toHaveLength(2)
    expect(orderA).toContain('r1')
    expect(orderA).toContain('r2')
    expect(orderA).toEqual(orderB)
  })

  it('undoes and redoes an add', () => {
    const { a } = twoBoards()

    addShape(a, rect)
    expect(toBoardState(a).shapes.r1).toEqual(rect)

    a.undoManager.undo()
    expect(toBoardState(a).shapes.r1).toBeUndefined()

    a.undoManager.redo()
    expect(toBoardState(a).shapes.r1).toEqual(rect)
  })

  it('undoes separate updates and restores their old fields', () => {
    const { a } = twoBoards()
    addShape(a, rect)

    updateShape(a, 'r1', { x: 25 })
    updateShape(a, 'r1', { fill: 'blue' })

    expect(a.undoManager.undoStack).toHaveLength(3)

    a.undoManager.undo()
    expect(toBoardState(a).shapes.r1).toEqual({ ...rect, x: 25 })

    a.undoManager.undo()
    expect(toBoardState(a).shapes.r1).toEqual(rect)
  })

  it('syncs and undoes a no-fill update as one local transaction', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    const origins: unknown[] = []
    const onTransaction = (transaction: Y.Transaction) => origins.push(transaction.origin)
    a.doc.on('afterTransaction', onTransaction)
    updateShape(a, 'r1', { fill: null })
    a.doc.off('afterTransaction', onTransaction)
    sync()

    expect(toBoardState(b).shapes.r1).toMatchObject({ fill: null })
    expect(origins).toEqual([LOCAL])

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes.r1).toMatchObject({ fill: 'red' })

    a.undoManager.redo()
    sync()
    expect(toBoardState(b).shapes.r1).toMatchObject({ fill: null })
  })

  it('syncs and undoes a selected shape stroke color', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    updateShape(a, 'r1', { stroke: '#123456' })
    sync()
    expect(toBoardState(b).shapes.r1).toMatchObject({ stroke: '#123456' })

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes.r1).toEqual(rect)
  })

  it('syncs and undoes a stroke width update', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    updateShape(a, 'r1', { strokeWidth: 7 })
    sync()
    expect(toBoardState(b).shapes.r1).toMatchObject({ strokeWidth: 7 })

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes.r1).toEqual(rect)
  })

  it('syncs and undoes a dashed stroke style', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    updateShape(a, 'r1', { strokeStyle: 'dashed' })
    sync()
    expect(toBoardState(b).shapes.r1).toMatchObject({ strokeStyle: 'dashed' })

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes.r1).toEqual(rect)
  })

  it('syncs and undoes a text font color', () => {
    const { a, b, sync } = twoBoards()
    const text: Shape = {
      id: 'text-1',
      type: 'text',
      x: 0,
      y: 0,
      width: 120,
      height: 24,
      text: 'Hello',
      fontSize: 16,
      fill: '#ffffff',
    }
    const sticky: Shape = {
      id: 'sticky-1',
      type: 'sticky',
      x: 20,
      y: 30,
      width: 120,
      height: 100,
      text: 'Note',
      fontSize: 16,
      fill: '#fde68a',
    }
    addShape(a, text)
    addShape(a, sticky)
    sync()

    updateShape(a, 'text-1', { fontColor: '#123456' })
    updateShape(a, 'sticky-1', { fontColor: '#654321' })
    sync()
    expect(toBoardState(b).shapes['text-1']).toMatchObject({ fontColor: '#123456' })
    expect(toBoardState(b).shapes['sticky-1']).toMatchObject({ fontColor: '#654321' })

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes['sticky-1']).toEqual(sticky)

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes['text-1']).toEqual(text)
  })

  it('syncs and undoes font size changes for text and sticky notes', () => {
    const { a, b, sync } = twoBoards()
    const text: Shape = {
      id: 'text-1',
      type: 'text',
      x: 0,
      y: 0,
      width: 120,
      height: 24,
      text: 'Hello',
      fontSize: 20,
      fill: '#ffffff',
    }
    const sticky: Shape = {
      id: 'sticky-1',
      type: 'sticky',
      x: 20,
      y: 30,
      width: 120,
      height: 100,
      text: 'Note',
      fontSize: 20,
      fill: '#fde68a',
    }
    addShape(a, text)
    addShape(a, sticky)
    sync()

    updateShape(a, 'text-1', { fontSize: 32 })
    updateShape(a, 'sticky-1', { fontSize: 28 })
    sync()
    expect(toBoardState(b).shapes['text-1']).toMatchObject({ fontSize: 32 })
    expect(toBoardState(b).shapes['sticky-1']).toMatchObject({ fontSize: 28 })

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes['sticky-1']).toEqual(sticky)

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes['text-1']).toEqual(text)
  })

  it('syncs and independently undoes bold, italic, and alignment changes', () => {
    const { a, b, sync } = twoBoards()
    const text: Shape = {
      id: 'text-1',
      type: 'text',
      x: 0,
      y: 0,
      width: 120,
      height: 24,
      text: 'Hello',
      fontSize: 20,
      fill: '#ffffff',
    }
    addShape(a, text)
    sync()

    updateShape(a, 'text-1', { bold: true })
    updateShape(a, 'text-1', { italic: true })
    updateShape(a, 'text-1', { textAlign: 'center' })
    sync()
    expect(toBoardState(b).shapes['text-1']).toMatchObject({
      bold: true,
      italic: true,
      textAlign: 'center',
    })

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes['text-1']).not.toHaveProperty('textAlign')

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes['text-1']).not.toHaveProperty('italic')

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes['text-1']).toEqual(text)
  })

  it('syncs and undoes opacity changes', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    updateShape(a, 'r1', { opacity: 35 })
    sync()
    expect(toBoardState(b).shapes.r1).toMatchObject({ opacity: 35 })

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes.r1).toEqual(rect)
  })

  it('undoes a delete and restores the shape fields and layer position', () => {
    const { a } = twoBoards()
    const r2: Shape = { ...rect, id: 'r2', x: 20, fill: 'green' }
    const r3: Shape = { ...rect, id: 'r3', x: 40, fill: 'blue' }
    addShape(a, r2)
    addShape(a, rect)
    addShape(a, r3)

    deleteShape(a, 'r1')
    expect(toBoardState(a).shapes.r1).toBeUndefined()
    expect(toBoardState(a).order).toEqual(['r2', 'r3'])

    a.undoManager.undo()
    expect(toBoardState(a).shapes.r1).toEqual(rect)
    expect(toBoardState(a).order).toEqual(['r2', 'r1', 'r3'])
  })

  it('does not undo remote edits', () => {
    const { a, b, sync } = twoBoards()

    addShape(b, rect)
    sync()

    expect(a.undoManager.undoStack).toHaveLength(0)

    a.undoManager.undo()
    sync()

    expect(toBoardState(a).shapes.r1).toEqual(rect)
    expect(toBoardState(b).shapes.r1).toEqual(rect)
  })

  it('undoes only the local users changes', () => {
    const { a, b, sync } = twoBoards()
    const r2: Shape = { ...rect, id: 'r2', fill: 'green' }

    addShape(a, rect)
    addShape(b, r2)
    sync()

    a.undoManager.undo()
    sync()

    expect(toBoardState(a).shapes.r1).toBeUndefined()
    expect(toBoardState(b).shapes.r1).toBeUndefined()
    expect(toBoardState(a).shapes.r2).toEqual(r2)
    expect(toBoardState(b).shapes.r2).toEqual(r2)
  })

  it('clears redo when a new action is performed', () => {
    const { a } = twoBoards()
    addShape(a, rect)

    a.undoManager.undo()
    expect(a.undoManager.redoStack).toHaveLength(1)

    addShape(a, { ...rect, id: 'r2', fill: 'green' })
    expect(a.undoManager.redoStack).toHaveLength(0)
  })

  it('syncs undo and redo changes', () => {
    const { a, b, sync } = twoBoards()
    addShape(a, rect)
    sync()

    a.undoManager.undo()
    sync()
    expect(toBoardState(b).shapes.r1).toBeUndefined()
    expect(toBoardState(b).order).not.toContain('r1')

    a.undoManager.redo()
    sync()
    expect(toBoardState(b).shapes.r1).toEqual(rect)
    expect(toBoardState(b).order).toContain('r1')
  })

  it('merges independent offline edits', () => {
    const { a, b, sync: s } = twoBoards()
    addShape(a, { ...rect }); s()

    // "offline": no sync between these edits
    updateShape(a, 'r1', { x: 100 })
    addShape(b, { ...rect, id: 'r2' })
    updateShape(b, 'r1', { fill: 'blue' })

    s()
    expect(toBoardState(a)).toEqual(toBoardState(b))
    expect(toBoardState(a).shapes.r1).toMatchObject({ x: 100, fill: 'blue' })
    expect(toBoardState(a).order).toContain('r2')
  })

  it('keeps remote updates out of undo history', () => {
    const { a, b, sync: s } = twoBoards()
    addShape(b, { ...rect }); s()
    expect(a.undoManager.undoStack.length).toBe(0)
  })

  it('undo after a merge only reverts my own edit', () => {
    const { a, b, sync: s } = twoBoards()
    addShape(a, { ...rect }); s()
    updateShape(a, 'r1', { x: 100 })
    updateShape(b, 'r1', { fill: 'blue' })
    s()
    a.undoManager.undo()
    s()
    expect(toBoardState(b).shapes.r1).toMatchObject({ x: 0, fill: 'blue' })
    expect(toBoardState(a)).toEqual(toBoardState(b))
  })
})

