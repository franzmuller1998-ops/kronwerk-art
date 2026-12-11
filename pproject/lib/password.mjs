import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const run = (pw, salt) => new Promise((res, rej) => scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k))))

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await run(password, salt)
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}

export async function verifyPassword(password, stored) {
  const [alg, s, k] = String(stored).split('$')
  if (alg !== 'scrypt' || !s || !k) return false
  const expected = Buffer.from(k, 'base64')
  const actual = await run(password, Buffer.from(s, 'base64'))
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
