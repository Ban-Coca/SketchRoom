import * as Y from 'yjs'
import { loadSnapshot, saveSnapshot } from './db'

const SAVE_DELAY_MS = 2000
const SAVE_MAX_WAIT_MS = 10000
const DB_ORIGIN = 'db'

interface Entry {
    name: string
    doc: Y.Doc
    loaded: boolean
    dirty: boolean
    timer: NodeJS.Timeout | null
    firstPendingAt: number
    saving: Promise<void>
}

const entries = new Map<string, Entry>()

async function doSave(e: Entry): Promise<void> {
    if(!e.loaded || !e.dirty) return
    e.dirty = false

    try {
        const bytes = Y.encodeStateAsUpdate(e.doc)
        await saveSnapshot(e.name, bytes)
        console.log(`saved ${e.name} (${bytes.length} bytes)`)
    } catch (err) {
        e.dirty = true
        console.error(`save failed for ${e.name}`, err)
    }
}

function enqueueSave(e: Entry): Promise<void> {
    e.saving = e.saving.then(() => doSave(e))
    return e.saving
}

function scheduleSave(e: Entry): void {
    const now = Date.now()
    if (e.timer) clearTimeout(e.timer)
    else e.firstPendingAt = now
    const wait = Math.min(SAVE_DELAY_MS, Math.max(0, e.firstPendingAt + SAVE_MAX_WAIT_MS - now))
    e.timer = setTimeout(() => {
        e.timer = null
        void enqueueSave(e)
    }, wait)
}

export async function bindState(name: string, doc: Y.Doc): Promise<void> {
    const e: Entry = {
        name, doc, loaded: false, dirty: false,
        timer: null, firstPendingAt: 0, saving: Promise.resolve(),
    }
    entries.set(name, e)

    doc.on('update', (_update: Uint8Array, origin: unknown) => {
        if (origin === DB_ORIGIN) return // loading the snapshot is not a change to save
        e.dirty = true
        if (e.loaded) scheduleSave(e)
    })

    try {
        const saved = await loadSnapshot(name)
        if (saved) Y.applyUpdate(doc, saved, DB_ORIGIN)
        e.loaded = true
        console.log(`loaded ${name} (${saved ? saved.length + ' bytes' : 'new board'})`)
        if (e.dirty) scheduleSave(e) // clients wrote while the load was running
    } catch (err) {
        console.error(`load failed for ${name}, this room will NOT be saved`, err)
    }
}

export async function writeState(name: string, _doc: Y.Doc): Promise<void> {
    const e = entries.get(name)
    if (!e) return
    if (e.timer) { clearTimeout(e.timer); e.timer = null }
    await enqueueSave(e)
    if (entries.get(name) === e) entries.delete(name)
}

export async function flushAll(): Promise<void> {
    await Promise.all(
        [...entries.values()].map((e) => {
        if (e.timer) { clearTimeout(e.timer); e.timer = null }
        return enqueueSave(e)
        }),
    )
}