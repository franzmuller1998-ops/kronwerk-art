import crypto from 'node:crypto'
import { getDb } from './db'

/** Заглушка вместо пароля у профиля, созданного админом: это не scrypt-хеш, поэтому войти с ней нельзя. */
export const UNCLAIMED = 'invite$'

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex')
const now = () => Math.floor(Date.now() / 1000)
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/ // 32 байта в base64url

/** Создаёт ссылку. Прежние неиспользованные ссылки этого профиля аннулируются. В базе остаётся только хеш: токен виден один раз. */
export function createInvite(userId: number, days: number) {
  const db = getDb()
  const token = crypto.randomBytes(32).toString('base64url')
  const expiresAt = now() + days * 86400
  db.transaction(() => {
    db.prepare('DELETE FROM invites WHERE user_id = ? AND used_at IS NULL').run(userId)
    db.prepare('INSERT INTO invites (user_id, token_hash, expires_at) VALUES (?,?,?)').run(userId, sha(token), expiresAt)
  })()
  return { token, expiresAt }
}

export const revokeInvites = (userId: number) => getDb().prepare('DELETE FROM invites WHERE user_id = ? AND used_at IS NULL').run(userId).changes

export type InviteInfo = { id: number; user_id: number; name: string; handle: string; expires_at: number }

/** Действующее приглашение: не использовано, не истекло, профиль всё ещё без пароля и не заблокирован. */
export function findInvite(token: string): InviteInfo | null {
  if (!TOKEN_RE.test(token)) return null
  return (getDb().prepare(`
    SELECT i.id, i.user_id, i.expires_at, u.name, u.handle FROM invites i JOIN users u ON u.id = i.user_id
    WHERE i.token_hash = ? AND i.used_at IS NULL AND i.expires_at > ? AND u.password_hash = ? AND u.banned_at IS NULL AND u.role = 'user'`)
    .get(sha(token), now(), UNCLAIMED) as InviteInfo | undefined) ?? null
}

/** Атомарно гасит приглашение и задаёт пароль. false: ссылку уже использовали, она истекла или профиль уже получил пароль. */
export function claimInvite(inviteId: number, userId: number, passwordHash: string): boolean {
  const db = getDb()
  try {
    return db.transaction(() => {
      const a = db.prepare('UPDATE invites SET used_at = ? WHERE id = ? AND user_id = ? AND used_at IS NULL AND expires_at > ?').run(now(), inviteId, userId, now())
      if (!a.changes) return false
      const b = db.prepare('UPDATE users SET password_hash = ? WHERE id = ? AND password_hash = ? AND banned_at IS NULL').run(passwordHash, userId, UNCLAIMED)
      if (!b.changes) throw new Error('claim failed') // откатывает и гашение приглашения
      return true
    })()
  } catch {
    return false
  }
}
