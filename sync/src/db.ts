import { Pool } from 'pg'
import { log } from './logger'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
pool.on('error', (error) => log('error', 'db.pool.error', { error }))

export async function ensureSchema(): Promise<void> {
    const startedAt = Date.now()
    log('info', 'db.schema.ensure.started')
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS board_snapshots (
                board_id    text PRIMARY KEY,
                ydoc_state  bytea NOT NULL,
                updated_at  timestamptz NOT NULL DEFAULT now()
            )
        `)
        log('info', 'db.schema.ensure.completed', { durationMs: Date.now() - startedAt })
    } catch (error) {
        log('error', 'db.schema.ensure.failed', { durationMs: Date.now() - startedAt, error })
        throw error
    }
}

export async function loadSnapshot(boardId: string): Promise<Uint8Array | null> {
    const startedAt = Date.now()
    try {
        const { rows } = await pool.query<{ ydoc_state: Buffer }>(
            'SELECT ydoc_state FROM board_snapshots WHERE board_id = $1',
            [boardId],
        )
        const snapshot = rows.length ? new Uint8Array(rows[0].ydoc_state) : null

        log('debug', 'db.snapshot.load.completed', {
            boardId,
            found: snapshot !== null,
            bytes: snapshot?.length ?? 0,
            durationMs: Date.now() - startedAt,
        })
        return snapshot
    } catch (error) {
        log('error', 'db.snapshot.load.failed', { boardId, durationMs: Date.now() - startedAt, error })
        throw error
    }
}

export async function saveSnapshot(boardId: string, bytes: Uint8Array): Promise<void> {
    const startedAt = Date.now()
    try {
        await pool.query(
            `INSERT INTO board_snapshots (board_id, ydoc_state, updated_at)
            VALUES ($1, $2, now())
            ON CONFLICT (board_id)
            DO UPDATE SET ydoc_state = EXCLUDED.ydoc_state, updated_at = now()`,
            [boardId, Buffer.from(bytes)],
        )
        log('debug', 'db.snapshot.save.completed', {
            boardId,
            bytes: bytes.length,
            durationMs: Date.now() - startedAt,
        })
    } catch (error) {
        log('error', 'db.snapshot.save.failed', {
            boardId,
            bytes: bytes.length,
            durationMs: Date.now() - startedAt,
            error,
        })
        throw error
    }
}

export async function closeDb(): Promise<void> {
    const startedAt = Date.now()
    log('info', 'db.pool.close.started')
    try {
        await pool.end()
        log('info', 'db.pool.close.completed', { durationMs: Date.now() - startedAt })
    } catch (error) {
        log('error', 'db.pool.close.failed', { durationMs: Date.now() - startedAt, error })
        throw error
    }
}