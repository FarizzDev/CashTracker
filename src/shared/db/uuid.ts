const HEX = '0123456789abcdef'

function randomHex(length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) {
    out += HEX.charAt(Math.floor(Math.random() * 16))
  }
  return out
}

/** UUID v4: pakai crypto.randomUUID bila tersedia, fallback Math.random. */
export function newUuid(): string {
  const c = globalThis.crypto
  if (typeof c?.randomUUID === 'function') return c.randomUUID()
  return (
    randomHex(8) +
    '-' +
    randomHex(4) +
    '-4' +
    randomHex(3) +
    '-' +
    HEX.charAt(8 + Math.floor(Math.random() * 4)) +
    randomHex(3) +
    '-' +
    randomHex(12)
  )
}
