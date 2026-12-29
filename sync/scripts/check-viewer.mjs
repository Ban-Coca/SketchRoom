import { WebSocket } from 'ws'
import * as Y from 'yjs'
import * as sync from 'y-protocols/sync'
import * as encoding from 'lib0/encoding'
import * as decoding from 'lib0/decoding'

const { BOARD, SENDER, OWNER } = process.env
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function connect(token) {
  const ws = new WebSocket(`ws://localhost:1234/${BOARD}`, {
    origin: 'http://localhost:5173',
    headers: { Cookie: `sketchroom_token=${token}` },
  })
  ws.on('close', (code) => { if (code >= 4000) { console.log('closed', code); process.exit(1) } })
  return new Promise((resolve) => ws.on('open', () => resolve(ws)))
}

function send(ws, write) {
  const encoder = encoding.createEncoder()
  encoding.writeVarUint(encoder, 0) // sync message
  write(encoder)
  ws.send(encoding.toUint8Array(encoder))
}

const value = Date.now()
const sender = await connect(SENDER)
await wait(500)
const edit = new Y.Doc()
edit.getMap('hack').set('value', value)
send(sender, (e) => sync.writeUpdate(e, Y.encodeStateAsUpdate(edit)))
await wait(500)

const reader = await connect(OWNER)
const copy = new Y.Doc()
reader.on('message', (data) => {
  const decoder = decoding.createDecoder(new Uint8Array(data))
  if (decoding.readVarUint(decoder) === 0) {
    sync.readSyncMessage(decoder, encoding.createEncoder(), copy, null)
  }
})
send(reader, (e) => sync.writeSyncStep1(e, copy))
await wait(1000)
console.log(copy.getMap('hack').get('value') === value ? 'EDIT APPLIED' : 'EDIT BLOCKED')
process.exit(0)