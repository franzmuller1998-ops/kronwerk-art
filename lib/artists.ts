import { getDb } from './db'
import { UNCLAIMED } from './invites'

export type AdminArtist = {
  id: number; handle: string; name: string; bio: string; contact: string; created_at: number; banned_at: number | null
  unclaimed: number; works_total: number; works_hidden: number; invite_expires: number | null
}

// «Художник» = любой обычный (не админ) профиль. email и хеш пароля не выбираются.
const SELECT = `SELECT u.id, u.handle, u.name, u.bio, u.contact, u.created_at, u.banned_at,
  (u.password_hash = ?) AS unclaimed,
  (SELECT COUNT(*) FROM works w WHERE w.user_id = u.id) AS works_total,
  (SELECT COUNT(*) FROM works w WHERE w.user_id = u.id AND w.publication = 'hidden') AS works_hidden,
  (SELECT MAX(i.expires_at) FROM invites i WHERE i.user_id = u.id AND i.used_at IS NULL) AS invite_expires
  FROM users u WHERE u.role = 'user'`

export function adminListArtists({ q = '', page = 1, limit = 30 }: { q?: string; page?: number; limit?: number }) {
  const where: string[] = []
  const args: (string | number)[] = []
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
    where.push(`(u.name LIKE ? ESCAPE '\\' OR u.handle LIKE ? ESCAPE '\\')`)
    args.push(like, like)
  }
  const w = where.length ? ` AND ${where.join(' AND ')}` : ''
  const db = getDb()
  const total = (db.prepare(`SELECT COUNT(*) c FROM users u WHERE u.role = 'user'${w}`).get(...args) as { c: number }).c
  const items = db.prepare(`${SELECT}${w} ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?`).all(UNCLAIMED, ...args, limit, (page - 1) * limit) as AdminArtist[]
  return { items, total, pages: Math.max(1, Math.ceil(total / limit)) }
}

export const getAdminArtist = (id: number) => getDb().prepare(`${SELECT} AND u.id = ?`).get(UNCLAIMED, id) as AdminArtist | undefined
