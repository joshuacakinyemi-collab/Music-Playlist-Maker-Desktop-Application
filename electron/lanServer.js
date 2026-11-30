// Same Wi-Fi mode: the host's own app runs a small signal server, so no
// server has to be deployed anywhere. It only runs while someone is
// hosting — start() when they press Host, stop() when they're done.
//
// Same messages as Signal-server/signal.js (create / join / signal), with
// one change: the host picks the room name, because the friend's app
// already knows it (see frontend/src/connect/lanCode.js).

const { WebSocketServer } = require('ws')
const crypto = require('crypto')

let wss = null
const rooms = new Map()

function makeCode() {
  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let code = ''
  while (code.length < 6) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)]
  }
  if (rooms.has(code)) return makeCode()
  return code
}

function sendTo(socket, message) {
  if (socket && socket.readyState === socket.OPEN) socket.send(JSON.stringify(message))
}

function handleConnection(ws) {
  ws.on('message', (raw) => {
    let msg
    try { msg = JSON.parse(raw) } catch { return }

    switch (msg.type) {
      case 'create': {
        const code = typeof msg.code === 'string' && msg.code ? msg.code : makeCode()
        // A fresh Host replaces any old room with the same name.
        const old = rooms.get(code)
        if (old) sendTo(old.guest, { type: 'peer-left' })
        rooms.set(code, { host: ws, guest: null })
        ws.code = code
        sendTo(ws, { type: 'created', code })
        break
      }
      case 'join': {
        const room = rooms.get(msg.code)
        if (!room) {
          sendTo(ws, { type: 'error', message: "Your friend isn't hosting right now." })
          break
        }
        if (room.guest) {
          sendTo(ws, { type: 'error', message: 'Someone else already joined.' })
          break
        }
        room.guest = ws
        ws.code = msg.code
        sendTo(room.host, { type: 'peer-joined' })
        sendTo(ws, { type: 'peer-joined' })
        break
      }
      case 'signal': {
        const room = rooms.get(msg.code)
        if (!room) break
        const other = (ws === room.host) ? room.guest : room.host
        sendTo(other, { type: 'signal', data: msg.data })
        break
      }
    }
  })

  ws.on('close', () => {
    if (!ws.code) return
    const room = rooms.get(ws.code)
    if (!room || (ws !== room.host && ws !== room.guest)) return
    const other = (ws === room.host) ? room.guest : room.host
    sendTo(other, { type: 'peer-left' })
    rooms.delete(ws.code)
  })
}

// Resolves once the server is listening; rejects if it can't (for example
// the port is already taken by another program).
module.exports.start = (port) => {
  if (wss) return Promise.resolve(port) // already hosting

  return new Promise((resolve, reject) => {
    // maxPayload: messages are small (a profile picture is ~10KB), so refuse
    // anything huge someone on the network might send.
    const server = new WebSocketServer({ port, maxPayload: 256 * 1024 })
    server.once('listening', () => {
      wss = server
      server.on('connection', handleConnection)
      resolve(port)
    })
    server.once('error', (err) => {
      server.close()
      reject(err.code === 'EADDRINUSE'
        ? new Error('Another program is using the port Playlist Maker needs. Close it and try again.')
        : err)
    })
  })
}

module.exports.stop = () => {
  if (!wss) return
  for (const client of wss.clients) client.terminate()
  wss.close()
  wss = null
  rooms.clear()
}
