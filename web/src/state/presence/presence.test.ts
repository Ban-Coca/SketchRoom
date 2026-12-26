import { describe, expect, it } from 'vitest'
import { buildCursors, parsePoint } from './cursor'
import {
  buildPeers,
  parseUser,
} from './presence'

describe('parseUser', () => {
  it('validates required fields, trims and limits names, and defaults invalid colors', () => {
    expect(parseUser({ id: 'user-1', name: `  ${'A'.repeat(30)}  `, color: 'red' })).toEqual({
      id: 'user-1',
      name: 'A'.repeat(24),
      color: '#64748b',
    })
    expect(parseUser({ id: 'user-2', name: '  Alex  ', color: '#aBc123' })).toEqual({
      id: 'user-2',
      name: 'Alex',
      color: '#aBc123',
    })
  })

  it.each([
    null,
    undefined,
    42,
    {},
    { id: '', name: 'Alex' },
    { id: 'x'.repeat(65), name: 'Alex' },
    { id: 'user-1', name: 42 },
    { id: 'user-1', name: '   ' },
  ])('rejects invalid users: %j', raw => {
    expect(parseUser(raw)).toBeNull()
  })
})

describe('buildPeers', () => {
  it('merges tabs by user, puts the current user first, and sorts other users', () => {
    const peers = buildPeers(
      new Map([
        [1, { user: { id: 'z', name: 'Zoe', color: '#123456' } }],
        [2, { user: { id: 'me', name: 'Me', color: '#abcdef' } }],
        [3, { user: { id: 'a', name: 'Alex', color: '#654321' } }],
        [4, { user: { id: 'z', name: 'Zoe', color: '#123456' } }],
        [5, { user: { id: '', name: 'Invalid' } }],
      ]),
      'me',
    )

    expect(peers).toEqual([
      { id: 'me', name: 'Me', color: '#abcdef', isMe: true, tabs: 1 },
      { id: 'a', name: 'Alex', color: '#654321', isMe: false, tabs: 1 },
      { id: 'z', name: 'Zoe', color: '#123456', isMe: false, tabs: 2 },
    ])
  })
})

describe('parsePoint', () => {
  it('accepts finite coordinates within the supported range', () => {
    expect(parsePoint({ x: -1e7, y: 1e7 })).toEqual({ x: -1e7, y: 1e7 })
  })

  it.each([
    null,
    undefined,
    '1,2',
    {},
    { x: 1 },
    { x: Number.NaN, y: 0 },
    { x: 0, y: Number.POSITIVE_INFINITY },
    { x: 1e7 + 1, y: 0 },
    { x: 0, y: -1e7 - 1 },
  ])('rejects invalid or out-of-range points: %j', raw => {
    expect(parsePoint(raw)).toBeNull()
  })
})

describe('buildCursors', () => {
  it('filters the local client and invalid cursor states, then sorts by client id', () => {
    const cursors = buildCursors(
      new Map([
        [9, { user: { id: 'nine', name: 'Nine' }, cursor: { x: 9, y: 9 } }],
        [1, { user: { id: 'one', name: 'One' }, cursor: { x: 1, y: 2 } }],
        [2, { user: { id: 'me', name: 'Me' }, cursor: { x: 0, y: 0 } }],
        [3, { user: { id: 'bad-point', name: 'Bad point' }, cursor: { x: Infinity, y: 0 } }],
        [4, { user: { id: '', name: 'Bad user' }, cursor: { x: 4, y: 4 } }],
      ]),
      2,
    )

    expect(cursors).toEqual([
      { clientId: 1, user: { id: 'one', name: 'One', color: '#64748b' }, x: 1, y: 2 },
      { clientId: 9, user: { id: 'nine', name: 'Nine', color: '#64748b' }, x: 9, y: 9 },
    ])
  })
})
