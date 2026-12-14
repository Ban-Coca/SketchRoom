import * as Y from 'yjs'

function sync(a, b) {
    Y.applyUpdate(b, Y.encodeStateAsUpdate(a, Y.encodeStateVector(b)))
    Y.applyUpdate(a, Y.encodeStateAsUpdate(b, Y.encodeStateVector(a)))
}

function createPlainSyncedDocs() {
    const docA = new Y.Doc()
    const docB = new Y.Doc()
    const shapesA = docA.getMap('shapes')
    const shapesB = docB.getMap('shapes')

    shapesA.set('r1', { id: 'r1', type: 'rect', x: 0, y: 0 })
    sync(docA, docB)

    return { docA, docB, shapesA, shapesB }
}

function createMappedSyncedDocs() {
    const docA = new Y.Doc()
    const docB = new Y.Doc()
    const shapesA = docA.getMap('shapes')
    const shapesB = docB.getMap('shapes')

    const shapeA = new Y.Map()
    shapeA.set('id', 'r1')
    shapeA.set('type', 'rect')
    shapeA.set('x', 0)
    shapeA.set('y', 0)
    shapesA.set('r1', shapeA)
    sync(docA, docB)

    return { docA, docB, shapesA, shapesB }
}

console.log('Experiment 3: concurrent field edits')
for (let run = 1; run <= 5; run++) {
    const plain = createPlainSyncedDocs()
    plain.shapesA.set('r1', { ...plain.shapesA.get('r1'), x: 1 })
    plain.shapesB.set('r1', { ...plain.shapesB.get('r1'), x: 2 })
    sync(plain.docA, plain.docB)

    const mapped = createMappedSyncedDocs()
    mapped.shapesA.get('r1').set('x', 1)
    mapped.shapesB.get('r1').set('x', 2)
    sync(mapped.docA, mapped.docB)

    const plainA = plain.shapesA.get('r1').x
    const plainB = plain.shapesB.get('r1').x
    const mappedA = mapped.shapesA.get('r1').get('x')
    const mappedB = mapped.shapesB.get('r1').get('x')

    console.log({
        run,
        plain: { valueOnA: plainA, valueOnB: plainB, agreement: plainA === plainB },
        mapped: { valueOnA: mappedA, valueOnB: mappedB, agreement: mappedA === mappedB },
    })
}

console.log('Experiment 4: delete versus edit')
for (let run = 1; run <= 5; run++) {
    const plain = createPlainSyncedDocs()
    plain.shapesA.delete('r1')
    plain.shapesB.set('r1', { ...plain.shapesB.get('r1'), x: 42 })
    sync(plain.docA, plain.docB)

    const mapped = createMappedSyncedDocs()
    mapped.shapesA.delete('r1')
    mapped.shapesB.get('r1').set('x', 42)
    sync(mapped.docA, mapped.docB)

    const plainA = plain.shapesA.get('r1') ?? null
    const plainB = plain.shapesB.get('r1') ?? null
    const mappedA = mapped.shapesA.get('r1') ?? null
    const mappedB = mapped.shapesB.get('r1') ?? null

    console.log({
        run,
        plain: {
            shapeOnA: plainA,
            shapeOnB: plainB,
            agreement: JSON.stringify(plainA) === JSON.stringify(plainB),
        },
        mapped: {
            shapeOnA: mappedA ? Object.fromEntries(mappedA.entries()) : null,
            shapeOnB: mappedB ? Object.fromEntries(mappedB.entries()) : null,
            agreement: mappedA === null && mappedB === null ||
                mappedA !== null && mappedB !== null &&
                JSON.stringify(Object.fromEntries(mappedA.entries())) === JSON.stringify(Object.fromEntries(mappedB.entries())),
        },
    })
}

console.log('Experiment 4b: delete versus edit, nested Y.Map')
for (let run = 1; run <= 5; run++) {
    const { docA, docB, shapesA, shapesB } = createPlainSyncedDocs()

    // the shape must exist as a Y.Map on both docs before the conflict
    const shape = new Y.Map()
    shape.set('x', 0)
    shape.set('y', 0)
    shapesA.set('r1', shape)
    sync(docA, docB)

    shapesA.delete('r1')
    shapesB.get('r1').set('x', 42)
    sync(docA, docB)

    console.log({
        run,
        hasA: shapesA.has('r1'),
        hasB: shapesB.has('r1'),
    })
}

function getVisibleShape(shapes, deletedShapes, id) {
    return deletedShapes.get(id) === true ? null : shapes.get(id) ?? null
}

function removeTombstonedShapes(shapes, deletedShapes) {
    deletedShapes.forEach((isDeleted, id) => {
        if (isDeleted) shapes.delete(id)
    })
}

console.log('Experiment 5: delete-wins tombstone versus edit')
for (let run = 1; run <= 5; run++) {
    const docA = new Y.Doc()
    const docB = new Y.Doc()
    const shapesA = docA.getMap('shapes')
    const shapesB = docB.getMap('shapes')
    const deletedA = docA.getMap('deletedShapes')
    const deletedB = docB.getMap('deletedShapes')

    shapesA.set('r1', { id: 'r1', type: 'rect', x: 0, y: 0 })
    sync(docA, docB)

    shapesA.delete('r1')
    deletedA.set('r1', true)
    shapesB.set('r1', { ...shapesB.get('r1'), x: 42 })
    sync(docA, docB)

    removeTombstonedShapes(shapesA, deletedA)
    removeTombstonedShapes(shapesB, deletedB)
    sync(docA, docB)

    console.log({
        run,
        storedShapeOnA: shapesA.get('r1') ?? null,
        storedShapeOnB: shapesB.get('r1') ?? null,
        tombstoneOnA: deletedA.get('r1'),
        tombstoneOnB: deletedB.get('r1'),
        visibleShapeOnA: getVisibleShape(shapesA, deletedA, 'r1'),
        visibleShapeOnB: getVisibleShape(shapesB, deletedB, 'r1'),
    })
}