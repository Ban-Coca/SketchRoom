import http from 'node:http'
import { WebSocketServer } from 'ws'
import { setupWSConnection, setPersistence } from 'y-websocket/bin/utils'
import { closeDb } from './db'
import { bindState, writeState, flushAll } from './persistence'
import { log } from './logger'
import type { Duplex } from 'stream'
import { readCookie } from './cookies'
import { Access, getAccess, type Role } from './auth'
import type { WebSocket } from 'ws'

const ROOM_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const WEB_ORIGIN = process.env.WEB_ORIGIN ?? 'http://localhost:5173'
const host = process.env.HOST ?? 'localhost'
const port = Number(process.env.PORT ?? 1234)

setPersistence({ bindState, writeState, provider: null})

const server = http.createServer((req, res) => {
    log('debug', 'http.request', { method: req.method })
    if(req.url === '/health') {
        res.writeHead(200, { 'content-type': 'text/plain' })
        res.end('okay')
        return
    }
    res.writeHead(404)
    res.end()
})

const wss = new WebSocketServer({ noServer: true})

function reject(socket: Duplex, status: string) {
  socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
  socket.destroy()
}

function watchAccess(ws: WebSocket, room: string, token: string, role: Role) {
  const timer = setInterval(async () => {
    const now = await getAccess(room, token)
    if (!now.ok) {
      if (now.code !== 4503) ws.close(now.code)
    } else if (now.role !== role) {
      ws.close(1012, 'Role changed')
    }
  }, 30_000)
  ws.on('close', () => clearInterval(timer))
}

// wss.on('connection', (ws, req) => {
//     const room = (req.url ?? '/').slice(1).split('?')[0]
//     const remoteAddress = req.socket.remoteAddress ?? 'unknown'
//     log('info', 'websocket.connected', { room, remoteAddress })
//     ws.on('close', (code, reason) => {
//         log('info', 'websocket.disconnected', {
//             room,
//             remoteAddress,
//             code,
//             reason: reason.toString(),
//         })
//     })
//     ws.on('error', (error) => log('error', 'websocket.error', { room, remoteAddress, error }))

//     try {
//         setupWSConnection(ws, req)
//     } catch (error) {
//         log('error', 'websocket.setup.failed', { room, remoteAddress, error })
//         ws.close(1011, 'connection setup failed')
//     }
// })

server.on('upgrade', async (req, socket, head) => {
    socket.on('error', () => socket.destroy())

    const room = (req.url ?? '/').slice(1).split('?')[0]
    const remoteAddress = req.socket.remoteAddress ?? 'unknown'
    const rejected = (reason: string, status: string) => {
        log('warn', 'websocket.upgrade.rejected', { room, remoteAddress, reason, origin: req.headers.origin })
        reject(socket, status)
    }

    if (req.headers.origin !== WEB_ORIGIN) return rejected('wrong_origin', '403 Forbidden')
    if (!ROOM_PATTERN.test(room)) return rejected('invalid_room_name', '400 Bad Request')

    const token = readCookie(req.headers.cookie, 'sketchroom_token')
    const access: Access = token ? await getAccess(room, token) : { ok: false, code: 4401 }
    log('info', 'websocket.access', { room, access, hasToken: Boolean(token) })
    if (socket.destroyed) return

    wss.handleUpgrade(req, socket, head, (ws) => {
        ws.on('error', (error) => log('error', 'websocket.error', { room, remoteAddress, error }))
        ws.on('close', (code, reason) => {
            log('info', 'websocket.disconnected', { room, remoteAddress, code, reason: reason.toString() })
        })
        if (!access.ok) return ws.close(access.code)

        try {
            watchAccess(ws, room, token!, access.role)
            setupWSConnection(ws, req, { docName: room })
        } catch (error) {
            log('error', 'websocket.setup.failed', { room, remoteAddress, error })
            ws.close(1011, 'connection setup failed')
        }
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