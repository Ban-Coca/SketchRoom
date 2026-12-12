import { describe, expect, it } from 'vitest'

import { commit, createHistory, redo, undo } from '../src/state/history'
import type { BoardState } from '../src/state/type'

function state(id: number): BoardState {
  return { shapes: {}, order: [String(id)] }
}

describe('history state helpers', () => {
  it('creates a history with the initial state', () => {
    const initial = state(0)

    expect(createHistory(initial)).toEqual({
      past: [],
      present: initial,
      future: [],
    })
  })

  it('does not create a new history when committing the present state', () => {
    const initial = state(0)
    const history = createHistory(initial)

    expect(commit(history, initial)).toBe(history)
  })

  it('commits a new state and clears redo entries', () => {
    const first = state(1)
    const second = state(2)
    let history = createHistory(state(0))

    history = commit(history, first)
    history = undo(history)
    history = commit(history, second)

    expect(history).toEqual({
      past: [state(0)],
      present: second,
      future: [],
    })
  })

  it('undoes and redoes committed states', () => {
    const initial = state(0)
    const first = state(1)
    const second = state(2)
    let history = createHistory(initial)

    history = commit(history, first)
    history = commit(history, second)

    history = undo(history)
    expect(history).toEqual({
      past: [initial],
      present: first,
      future: [second],
    })

    history = redo(history)
    expect(history).toEqual({
      past: [initial, first],
      present: second,
      future: [],
    })
  })

  it('returns the same history when undo or redo is unavailable', () => {
    const initial = state(0)
    const history = createHistory(initial)

    expect(undo(history)).toBe(history)
    expect(redo(history)).toBe(history)
  })

  it('keeps only the latest 100 undo states', () => {
    let history = createHistory(state(0))

    for (let i = 1; i <= 101; i++) {
      history = commit(history, state(i))
    }

    expect(history.past).toHaveLength(100)
    expect(history.past[0].order).toEqual(['1'])
    expect(history.present.order).toEqual(['101'])
  })

  it('preserves multiple future entries in order', () => {
    const states = [state(0), state(1), state(2), state(3)]
    let history = createHistory(states[0])

    history = commit(history, states[1])
    history = commit(history, states[2])
    history = commit(history, states[3])
    history = undo(history)
    history = undo(history)
    history = undo(history)

    expect(history.present).toBe(states[0])
    expect(history.future).toEqual([states[1], states[2], states[3]])

    history = redo(history)
    history = redo(history)

    expect(history.present).toBe(states[2])
    expect(history.future).toEqual([states[3]])
  })
})
