import { createPeer } from './channel.js'

// Connecting through a signal server. Used by Same Wi-Fi mode, where the
// host's own app runs the server (see electron/lanServer.js).
//
// server: { url, room, unreachable }
//   url         — where the signal server is, e.g. 'ws://192.168.1.42:47613'
//   room        — room name both sides agree on (the server makes one if left out)
//   unreachable — error message to show if the server can't be reached

// host

export function host(server, profile, callbacks) {
  const { onCode, onError, onPeerLeft } = callbacks
  const ws = new WebSocket(server.url)
  const peer = createPeer(profile, callbacks)
  const { pc } = peer
  let code
  const signal = (data) => ws.send(JSON.stringify({ type: 'signal', code, data }))

  peer.attach(pc.createDataChannel('shady'))

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      signal({ kind: 'candidate', candidate: event.candidate })
    }
  }
  ws.onopen = () => { ws.send(JSON.stringify({ type: 'create', code: server.room })) }

  ws.onerror = () => onError(server.unreachable || 'Could not reach the server')

  let queue = Promise.resolve()

  ws.onmessage = (event) => {
    queue = queue.then(() => handleMessage(event)).catch((err) => onError(err.message))
  }

  async function handleMessage(event) {
    const msg = JSON.parse(event.data)
    switch (msg.type) {
      case 'created': {
        code = msg.code
        onCode?.(code)
        break
      }
      case 'peer-joined': {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        signal({ kind: 'offer', sdp: offer })
        break
      }
      case 'signal': {
        const data = msg.data
        if (data.kind === 'answer') await pc.setRemoteDescription(data.sdp)
        if (data.kind === 'candidate') await pc.addIceCandidate(data.candidate)
        break
      }
      case 'peer-left': {
        onPeerLeft()
        break
      }
      case 'error': {
        onError(msg.message)
        break
      }
    }
  }
  return { send: peer.send, close: () => { ws.close(); peer.close() } }
}

// join

export function join(server, profile, callbacks) {
  const { onError, onPeerLeft } = callbacks
  const ws = new WebSocket(server.url)
  const peer = createPeer(profile, callbacks)
  const { pc } = peer
  const code = server.room
  const signal = (data) => ws.send(JSON.stringify({ type: 'signal', code, data }))

  ws.onopen = () => { ws.send(JSON.stringify({ type: 'join', code })) }

  ws.onerror = () => onError(server.unreachable || 'Could not reach the server')

  pc.ondatachannel = (event) => peer.attach(event.channel)

  let queue = Promise.resolve()

  ws.onmessage = (event) => {
    queue = queue.then(() => handleMessage(event)).catch((err) => onError(err.message))
  }
  async function handleMessage(event) {
    const msg = JSON.parse(event.data)
    switch (msg.type) {
      case 'signal': {
        const data = msg.data
        if (data.kind === 'offer') {
          await pc.setRemoteDescription(data.sdp)
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)
          signal({ kind: 'answer', sdp: answer })
        }
        if (data.kind === 'candidate') {
          await pc.addIceCandidate(data.candidate)
        }
        break
      }
      case 'peer-left': {
        onPeerLeft()
        break
      }
      case 'error': {
        onError(msg.message)
        break
      }
    }
  }

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      signal({ kind: 'candidate', candidate: event.candidate })
    }
  }
  return { send: peer.send, close: () => { ws.close(); peer.close() } }
}
