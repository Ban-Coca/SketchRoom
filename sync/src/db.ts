import { Pool } from 'pg'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
pool.on('error', (err) => console.error('pg pool error', err))

export async function ensureSchema(): Promise<void> {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS board_snapshots (
            board_id    text PRIMARY KEY,
            ydoc_state  bytea NOT NULL,
            updated_at  timestamptz NOT NULL DEFAULT now()
        )    
    `)
}

export async function loadSnapshot(boardId: string): Promise<Uint8Array | null> {
    const { rows } = await pool.query<{ ydoc_state: Buffer }>(
        'SELECT ydoc_state FROM board_snapshots WHERE board_id = $1',
        [boardId]
    )

    return rows.length ? new Uint8Array(rows[0].ydoc_state) : null
}

export async function saveSnapshot(boardId: string, bytes: Uint8Array): Promise<void> {
    await pool.query(
        `INSERT INTO board_snapshots (board_id, ydoc_state, updated_at)
        VALUES ($1, $2, now())
        ON CONFLICT (board_id)
        DO UPDATE SET ydoc_state = EXCLUDED.ydoc_state, updated_at = now()`,
        [boardId, Buffer.from(bytes)] 
    )
}

export async function closeDb(): Promise<void> {
    await pool.end()
}