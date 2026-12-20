import http from 'node:http'
import { WebSocketServer } from 'ws'
import { setupWSConnection, setPersistence } from 'y-websocket/bin/utils'
import { ensureSchema, closeDb } from './db'
import { bindState, writeState, flushAll } from './persistence'

const host = process.env.HOST ?? 'localhost'
const port = Number(process.env.PORT ?? 1234)
const ROOM_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

setPersistence({ bindState, writeState, provider: null})

const server = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('okay')
})

const wss = new WebSocketServer({ noServer: true})
wss.on('connection', (ws, req) =>  setupWSConnection(ws, req))

server.on('upgrade', (req, socket, head) => {
    const room = (req.url ?? '/').slice(1).split('?')[0]
    if(!ROOM_PATTERN.test(room)) {
        socket.write('HTTP/1.1 400 Bad Request\r\n\r\n')
        socket.destroy()
        return
    }

    wss.handleUpgrade(req, socket, head, (ws) =>  wss.emit('connection', ws, req))
})

let shuttingDown = false
async function shutdown(signal: string): Promise<void> {
    if(shuttingDown) return
    shuttingDown = true
    console.log(`${signal}: flushing boards and exiting`)
    const hardStop = setTimeout(() => process.exit(1), 8000)
    server.close()
    wss.clients.forEach((c) => c.close(1001, 'server restarting'))
    try {
        await flushAll()
        await closeDb()
    } finally {
        clearTimeout(hardStop)
    }
    console.log('flushed, bye')
    process.exit(0)
}

async function main(): Promise<void> {
    await ensureSchema()
    server.listen(port, host, () => console.log(`running at '${host}' on port ${port}`))
}

main().catch((err) => {
    console.error(err)
    process.exit(1)
})