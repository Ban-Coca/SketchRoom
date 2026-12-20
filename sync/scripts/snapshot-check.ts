import assert from 'node:assert/strict'
import * as Y from 'yjs'
import { ensureSchema, loadSnapshot, saveSnapshot, closeDb } from '../src/db'

const ROOM = 'snapshot-check-room'

function makeDoc() {
    const doc = new Y.Doc()
    const r1 = new Y.Map()
    r1.set('id', 'r1')
    r1.set('type', 'rect')
    r1.set('x', 10)
    r1.set('points', [1, 2, 3, 4])
    doc.getMap('shapes').set('r1', r1)
    doc.getArray('order').push(['r1'])
    return doc
}

async function main() {
    await ensureSchema()

    assert.equal(await loadSnapshot('does-not-exist'), null)

    const a = makeDoc()
    await saveSnapshot(ROOM, Y.encodeStateAsUpdate(a))

    const b = new Y.Doc()
    const savedA = await loadSnapshot(ROOM)
    assert(savedA !== null, 'snapshot should exist after saving')
    Y.applyUpdate(b, savedA)
    assert.deepEqual(b.getMap('shapes').toJSON(), a.getMap('shapes').toJSON())
    assert.deepEqual(b.getArray('order').toJSON(), a.getArray('order').toJSON())

    const r1 = a.getMap('shapes').get('r1')
    assert(r1 instanceof Y.Map)
    r1.set('x', 99)
    await saveSnapshot(ROOM, Y.encodeStateAsUpdate(a))

    const c = new Y.Doc()
    const savedB = await loadSnapshot(ROOM)
    assert(savedB !== null, 'snapshot should exist after saving')
    Y.applyUpdate(c, savedB)
    const cR1 = c.getMap('shapes').get('r1')
    assert(cR1 instanceof Y.Map)
    assert.equal(cR1.get('x'), 99)

    console.log('snapshot round trip OK')
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1 })
  .finally(closeDb)