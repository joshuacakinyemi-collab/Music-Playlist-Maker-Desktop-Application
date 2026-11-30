// Shared by every way of connecting (Same Wi-Fi and Anywhere): makes the
// RTCPeerConnection, hooks up the data channel, and hangs up cleanly.

export const config = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }

// callbacks: { onPeerProfile, onPeerMessage, onPeerLeft, onError }
//   onPeerMessage gets every message that isn't the profile (like a playlist).
// options.failGraceMs: how long to keep trying after the connection reports
//   'failed' before giving up. The Anywhere guest needs a long one: its side
//   starts trying the moment it makes the reply, but the host can't answer
//   until they paste that reply, which can take a while.
// options.failMessage: what to say if it does give up.
export function createPeer(profile, { onPeerProfile, onPeerMessage, onPeerLeft, onError }, { failGraceMs = 0, failMessage } = {}) {
  const pc = new RTCPeerConnection(config)
  let channel = null
  let closed = false
  let failTimer = null

  // Hooks up a data channel: the host makes one, the guest receives one.
  const attach = (ch) => {
    channel = ch
    channel.onopen = () => channel.send(JSON.stringify({ type: 'profile', name: profile.name, avatar: profile.avatar }))
    channel.onmessage = (event) => {
      let msg
      try { msg = JSON.parse(event.data) } catch { return }   // ignore garbage from the other side
      if (msg.type === 'profile') onPeerProfile(msg)
      else onPeerMessage?.(msg)
    }
    // Fires when the direct link closes for any reason, even if no server
    // is around to say "peer-left" (Anywhere mode has no server at all).
    channel.onclose = () => { if (!closed) onPeerLeft() }
  }

  const giveUp = () => {
    if (closed || pc.connectionState === 'connected') return
    onError(
      failMessage ||
      "Couldn't link the two computers. A firewall may be blocking Playlist Maker: on a Mac, check " +
      'System Settings → Network → Firewall → Options and set it to "Allow incoming connections". ' +
      'Strict networks like school Wi-Fi can also block it.'
    )
  }

  // 'failed' = every route tried so far has stopped working (strict firewall,
  // a network that blocks it, or the other side simply isn't ready yet).
  // It can still recover if the other side starts answering, so wait out the
  // grace period before giving up.
  pc.onconnectionstatechange = () => {
    if (closed) return
    if (pc.connectionState === 'connected') {
      clearTimeout(failTimer)
      failTimer = null
    } else if (pc.connectionState === 'failed' && !failTimer) {
      failTimer = setTimeout(giveUp, failGraceMs)
    }
  }

  // Our own hang-up: flag it first so the handlers above stay quiet.
  const close = () => {
    closed = true
    clearTimeout(failTimer)
    if (channel) channel.onclose = null
    pc.onconnectionstatechange = null
    pc.close()
  }

  // Sends a message to the other person. Works the same in both directions;
  // returns false if the connection isn't open (yet, or anymore).
  const send = (msg) => {
    if (!channel || channel.readyState !== 'open') return false
    channel.send(JSON.stringify(msg))
    return true
  }

  return { pc, attach, send, close }
}
