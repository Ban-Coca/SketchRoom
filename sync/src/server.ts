import http from 'node:http'
import { WebSocketServer } from 'ws'
import { setupWSConnection, setPersistence } from 'y-websocket/bin/utils'
import { closeDb } from './db'
import { bindState, writeState, flushAll } from './persistence'
import { log } from './logger'
import type { Duplex } from 'stream'
import { readCookie } from './cookies'

const WEB_ORIGIN = process.env.WEB_ORIGIN ?? 'http://localhost:5173'
const host = process.env.HOST ?? 'localhost'
const port = Number(process.env.PORT ?? 1234)
const ROOM_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

setPersistence({ bindState, writeState, provider: null})

const server = http.createServer((req, res) => {
    log('debug', 'http.request', { method: req.method })
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('okay')
})

const wss = new WebSocketServer({ noServer: true})

function reject(socket: Duplex, status: string) {
  socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
  socket.destroy()
}

wss.on('connection', (ws, req) => {
    const room = (req.url ?? '/').slice(1).split('?')[0]
    const remoteAddress = req.socket.remoteAddress ?? 'unknown'
    log('info', 'websocket.connected', { room, remoteAddress })
    ws.on('close', (code, reason) => {
        log('info', 'websocket.disconnected', {
            room,
            remoteAddress,
            code,
            reason: reason.toString(),
        })
    })
    ws.on('error', (error) => log('error', 'websocket.error', { room, remoteAddress, error }))

    try {
        setupWSConnection(ws, req)
    } catch (error) {
        log('error', 'websocket.setup.failed', { room, remoteAddress, error })
        ws.close(1011, 'connection setup failed')
    }
})

server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy())
    
    if(req.headers.origin !== WEB_ORIGIN) return reject(socket, '403 Forbidden')

    const room = (req.url ?? '/').slice(1).split('?')[0]
    if(!ROOM_PATTERN.test(room)) {
        log('warn', 'websocket.upgrade.rejected', {
            room,
            remoteAddress: req.socket.remoteAddress ?? 'unknown',
            reason: 'invalid_room_name',
        })
        return reject(socket, '400 Bad Request')
    }
    const token = readCookie(req.headers.cookie, 'sketchroom_token')
    
    wss.handleUpgrade(req, socket, head, (ws) =>  {
        ws.on('error', console.error)
        if(!token) return ws.close(4401, 'Not signed in')
        setupWSConnection(ws, req, { docName: room})
    })
})

server.on('error', (error) => {
    log('error', 'http.server.error', { error })
    process.exitCode = 1
})
wss.on('error', (error) => log('error', 'websocket.server.error', { error }))

let shuttingDown = false
async function shutdown(signal: string): Promise<void> {
    if(shuttingDown) return
    shuttingDown = true
    log('info', 'server.shutdown.started', {
        signal,
        connectedClients: wss.clients.size,
    })
    const hardStop = setTimeout(() => process.exit(1), 8000)
    server.close()
    wss.clients.forEach((c) => c.close(1001, 'server restarting'))
    try {
        await flushAll()
    } catch (error) {
        process.exitCode = 1
        log('error', 'server.shutdown.flush_failed', { error })
    }
    try {
        await closeDb()
    } catch (error) {
        process.exitCode = 1
        log('error', 'server.shutdown.database_close_failed', { error })
    } finally {
        clearTimeout(hardStop)
    }
    log('info', 'server.shutdown.completed', { exitCode: process.exitCode ?? 0 })
    process.exit(process.exitCode ?? 0)
}

process.on('SIGINT', () => { void shutdown('SIGINT') })
process.on('SIGTERM', () => { void shutdown('SIGTERM') })

async function main(): Promise<void> {
    log('info', 'server.starting', { host, port })
    server.listen(port, host, () => log('info', 'server.listening', { host, port }))
}

main().catch((err) => {
    log('error', 'server.startup.failed', { error: err })
    process.exit(1)
})