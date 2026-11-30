import { createPeer } from './channel.js'

// Anywhere mode: no server at all. The two people pass the offer and answer
// to each other themselves (Discord, text message…) as two codes:
//
//   host:   createInvite()  → invite code ──►  friend: acceptInvite(invite)
//   host:   acceptReply()   ◄── reply code ──  friend
//
// Each code holds a whole session description WITH every ICE candidate
// already inside, so nothing else ever needs to be sent.

const INVITE = 'INV1'
const REPLY = 'RPL1'

// Wait until every candidate has been found, so pc.localDescription
// contains all of them.
function waitForIce(pc) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') return resolve()
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') resolve()
    })
    setTimeout(resolve, 3000)
  })
}

// ── Description ⇄ code ─────────────────────
// JSON → gzip → base64url, the same idea as electron/share.js. zlib only
// exists in Node, so this uses the browser's built-in CompressionStream.

const gzip = (text) =>
  new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()

const gunzip = (bytes) =>
  new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()

const toBase64Url = (buffer) => {
  let binary = ''
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64Url = (text) => {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
}

async function encode(prefix, description) {
  const json = JSON.stringify({ t: description.type, s: description.sdp })
  return `${prefix}-${toBase64Url(await gzip(json))}`
}

async function decode(expected, code) {
  // Chat apps sometimes wrap long text across lines; drop all whitespace.
  const clean = code.replace(/\s+/g, '')
  const dash = clean.indexOf('-')
  const prefix = dash === -1 ? clean : clean.slice(0, dash)
  const body = dash === -1 ? '' : clean.slice(dash + 1)

  // Catch the common mix-ups with a clear message.
  if (prefix === INVITE && expected === REPLY) throw new Error("That's an invite code. Paste the reply code your friend sent back.")
  if (prefix === REPLY && expected === INVITE) throw new Error("That's a reply code. Paste the invite code your friend sent you.")
  if (prefix !== expected || !body) throw new Error("That code doesn't look right. Make sure you copied all of it.")

  let parsed
  try {
    parsed = JSON.parse(await gunzip(fromBase64Url(body)))
  } catch {
    throw new Error("That code is incomplete or damaged. Try copying it again.")
  }
  const wantType = expected === INVITE ? 'offer' : 'answer'
  if (parsed?.t !== wantType || typeof parsed.s !== 'string') {
    throw new Error("That code doesn't look right. Make sure you copied all of it.")
  }
  return { type: parsed.t, sdp: parsed.s }
}

// ── Host ────────────────────────────────────

// Makes an invite code. Keep the returned object around: acceptReply()
// only works on this same connection, so leaving the screen ruins the invite.
export async function createInvite(profile, callbacks) {
  const peer = createPeer(profile, callbacks)
  const { pc } = peer
  try {
    peer.attach(pc.createDataChannel('shady'))
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    await waitForIce(pc)
    const inviteCode = await encode(INVITE, pc.localDescription)

    const acceptReply = async (replyCode) => {
      const answer = await decode(REPLY, replyCode)
      await pc.setRemoteDescription(answer)
    }

    return { inviteCode, acceptReply, send: peer.send, close: peer.close }
  } catch (err) {
    peer.close()
    throw err
  }
}

// ── Friend ──────────────────────────────────

// Takes the host's invite, returns the reply code to send back. Once the
// host pastes it, the data channel opens on its own.
export async function acceptInvite(inviteCode, profile, callbacks) {
  // Check the code before making a connection, so a bad paste costs nothing.
  const offer = await decode(INVITE, inviteCode)

  // The host may take a while to paste the reply, so keep waiting for them.
  const peer = createPeer(profile, callbacks, {
    failGraceMs: 10 * 60 * 1000,
    failMessage: "Your friend didn't finish connecting in time. Make a new reply and send it again.",
  })
  const { pc } = peer
  try {
    pc.ondatachannel = (event) => peer.attach(event.channel)
    await pc.setRemoteDescription(offer)
    const answer = await pc.createAnswer()
    await pc.setLocalDescription(answer)
    await waitForIce(pc)
    const replyCode = await encode(REPLY, pc.localDescription)

    return { replyCode, send: peer.send, close: peer.close }
  } catch (err) {
    peer.close()
    throw err
  }
}
