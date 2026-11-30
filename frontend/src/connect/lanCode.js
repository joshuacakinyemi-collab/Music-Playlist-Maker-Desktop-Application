// Same Wi-Fi codes: the host's local address (like 192.168.1.42) in disguise.
// Local addresses only work inside one network, so they're safe to share —
// it's not the public IP the rest of the internet sees.

// The port the host's app listens on while hosting. The friend's app
// assumes the same one, so it never has to be in the code.
export const LAN_PORT = 47613

// The room name both sides use. Each host runs their own server, so there
// is only ever one room on it.
export const LAN_ROOM = 'LAN'

// Same letters as the signal server's codes: no O/0, I/1/L look-alikes.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const BASE = ALPHABET.length // 31

// 31^7 is about 27 billion, more than the ~4.3 billion possible IPv4
// addresses, so 7 letters always fit one.
export const LAN_CODE_LENGTH = 7

// '192.168.1.42' → 'K7Q2MXA'
export function encodeIp(ip) {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    throw new Error(`Not an IPv4 address: ${ip}`)
  }
  const [a, b, c, d] = parts
  let n = ((a * 256 + b) * 256 + c) * 256 + d

  // Like converting a number to binary, but in base 31: each step peels
  // off the last "digit". Padding to 7 keeps every code the same length.
  let code = ''
  for (let i = 0; i < LAN_CODE_LENGTH; i++) {
    code = ALPHABET[n % BASE] + code
    n = Math.floor(n / BASE)
  }
  return code
}

// 'K7Q2MXA' → '192.168.1.42'. Returns null if it isn't a valid code.
export function decodeIp(code) {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (clean.length !== LAN_CODE_LENGTH) return null

  let n = 0
  for (const letter of clean) {
    const digit = ALPHABET.indexOf(letter)
    if (digit === -1) return null
    n = n * BASE + digit
  }
  if (n > 0xffffffff) return null // bigger than any IPv4 address

  const parts = []
  for (let i = 0; i < 4; i++) {
    parts.unshift(n % 256)
    n = Math.floor(n / 256)
  }
  return parts.join('.')
}

// 'K7Q2MXA' → 'K7Q-2MXA', easier to read out loud.
export const formatLanCode = (code) => `${code.slice(0, 3)}-${code.slice(3)}`
