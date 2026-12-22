import * as Y from 'yjs'
import { loadSnapshot, saveSnapshot } from './db'
import { log } from './logger'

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
    if (!e.loaded || !e.dirty) {
        log('debug', 'persistence.save.skipped', {
            boardId: e.name,
            loaded: e.loaded,
            dirty: e.dirty,
        })
        return
    }
    e.dirty = false

    try {
        const startedAt = Date.now()
        const bytes = Y.encodeStateAsUpdate(e.doc)
        await saveSnapshot(e.name, bytes)
        log('info', 'persistence.save.completed', {
            boardId: e.name,
            bytes: bytes.length,
            durationMs: Date.now() - startedAt,
        })
    } catch (err) {
        e.dirty = true
        log('error', 'persistence.save.failed', { boardId: e.name, error: err })
        throw err
    }
}

function enqueueSave(e: Entry): Promise<void> {
    log('debug', 'persistence.save.queued', { boardId: e.name })
    e.saving = e.saving.catch(() => undefined).then(() => doSave(e))
    return e.saving
}

function scheduleSave(e: Entry): void {
    const now = Date.now()
    const rescheduled = e.timer !== null
    if (e.timer) clearTimeout(e.timer)
    else e.firstPendingAt = now
    const wait = Math.min(SAVE_DELAY_MS, Math.max(0, e.firstPendingAt + SAVE_MAX_WAIT_MS - now))
    log('debug', 'persistence.save.scheduled', {
        boardId: e.name,
        delayMs: wait,
        rescheduled,
    })
    e.timer = setTimeout(() => {
        e.timer = null
        void enqueueSave(e).catch((error) => {
            log('error', 'persistence.save.background_failed', { boardId: e.name, error })
        })
    }, wait)
}

export async function bindState(name: string, doc: Y.Doc): Promise<void> {
    log('info', 'persistence.room.bind.started', { boardId: name })
    const e: Entry = {
        name, doc, loaded: false, dirty: false,
        timer: null, firstPendingAt: 0, saving: Promise.resolve(),
    }
    entries.set(name, e)

    doc.on('update', (update: Uint8Array, origin: unknown) => {
        if (origin === DB_ORIGIN) {
            log('debug', 'persistence.update.ignored', { boardId: name, origin: 'database' })
            return
        }
        e.dirty = true
        log('debug', 'persistence.update.received', {
            boardId: name,
            bytes: update.length,
            loaded: e.loaded,
        })
        if (e.loaded) scheduleSave(e)
    })

    try {
        const saved = await loadSnapshot(name)
        if (saved) Y.applyUpdate(doc, saved, DB_ORIGIN)
        e.loaded = true
        log('info', 'persistence.room.bind.completed', {
            boardId: name,
            snapshotFound: saved !== null,
            bytes: saved?.length ?? 0,
        })
        if (e.dirty) scheduleSave(e) // clients wrote while the load was running
    } catch (err) {
        log('error', 'persistence.room.bind.failed', {
            boardId: name,
            saveDisabled: true,
            error: err,
        })
    }
}

export async function writeState(name: string, _doc: Y.Doc): Promise<void> {
    const e = entries.get(name)
    if (!e) {
        log('debug', 'persistence.room.write.skipped', { boardId: name, reason: 'not_bound' })
        return
    }
    const startedAt = Date.now()
    log('info', 'persistence.room.write.started', { boardId: name })
    if (e.timer) { clearTimeout(e.timer); e.timer = null }
    try {
        await enqueueSave(e)
    } catch (error) {
        log('error', 'persistence.room.write.failed', { boardId: name, error })
        throw error
    }
    if (entries.get(name) === e) entries.delete(name)
    log('info', 'persistence.room.write.completed', {
        boardId: name,
        durationMs: Date.now() - startedAt,
    })
}

export async function flushAll(): Promise<void> {
    const pending = [...entries.values()]
    const startedAt = Date.now()
    log('info', 'persistence.flush.started', { rooms: pending.length })
    try {
        await Promise.all(
            pending.map((e) => {
                if (e.timer) { clearTimeout(e.timer); e.timer = null }
                return enqueueSave(e)
            }),
        )
        log('info', 'persistence.flush.completed', {
            rooms: pending.length,
            durationMs: Date.now() - startedAt,
        })
    } catch (error) {
        log('error', 'persistence.flush.failed', {
            rooms: pending.length,
            durationMs: Date.now() - startedAt,
            error,
        })
        throw error
    }
}