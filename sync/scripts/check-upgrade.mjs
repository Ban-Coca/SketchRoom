import { WebSocket} from 'ws'

const url = 'ws://localhost:1234/b68cf227-640c-415b-a0d1-6d963eb21e68'
const good = 'http://localhost:5173'

function attempt(label, options) {
  const ws = new WebSocket(url, options)
  ws.on('unexpected-response', (_req, res) => { console.log(label, 'HTTP', res.statusCode); ws.terminate() })
  ws.on('close', (code) => console.log(label, 'closed', code))
  ws.on('open', () => { console.log(label, 'open'); setTimeout(() => ws.close(1000), 500) })
  ws.on('error', () => {})
}

attempt('wrong origin:', { origin: 'http://evil.test' })
attempt('no cookie:', { origin: good })
attempt('fake cookie:', { origin: good, headers: { Cookie: 'sketchroom_token=fake' } })
attempt('real cookie:', { origin: good, headers: { Cookie: `sketchroom_token=${process.env.TOKEN}` } }) 