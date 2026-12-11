import crypto from 'node:crypto'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { getDb } from './db'

const COOKIE = 'kw_session'
const TTL = 30 * 24 * 3600
const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex')
const now = () => Math.floor(Date.now() / 1000)

export type SessionUser = { id: number; email: string; handle: string; name: string; contact: string; role: 'user' | 'admin' }

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString('base64url')
  getDb().prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)').run(sha(token), userId, now() + TTL)
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: TTL,
    secure: process.env.COOKIE_SECURE === 'true', // true за HTTPS
  })
}

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  return (
    (getDb()
      .prepare(`SELECT u.id, u.email, u.handle, u.name, u.contact, u.role FROM sessions s JOIN users u ON u.id = s.user_id
                WHERE s.token_hash = ? AND s.expires_at > ? AND u.banned_at IS NULL`)
      .get(sha(token), now()) as SessionUser | undefined) ?? null
  )
})

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token))
  jar.delete(COOKIE)
  getDb().prepare('DELETE FROM sessions WHERE expires_at < ?').run(now())
}
