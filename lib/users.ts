import { getDb } from './db'
import { UNCLAIMED } from './invites'

export type AdminUser = {
  id: number; handle: string; name: string; created_at: number; banned_at: number | null
  unclaimed: number; sessions: number; works_total: number
}

export const USER_FILTERS = { active: 'Активные', banned: 'Заблокированные', unclaimed: 'Без пароля' } as const
export type UserFilter = keyof typeof USER_FILTERS

/**
 * Учётные записи для админки (role = 'user'). email и хеш пароля не выбираются.
 * «Без пароля» = профиль, созданный админом, в который ещё не входили. sessions = действующие сессии.
 */
export function adminListUsers({ q = '', status = '', page = 1, limit = 30 }: { q?: string; status?: string; page?: number; limit?: number }) {
  const where: string[] = [`u.role = 'user'`]
  const args: (string | number)[] = []
  if (status === 'active') { where.push('u.banned_at IS NULL AND u.password_hash <> ?'); args.push(UNCLAIMED) }
  else if (status === 'banned') where.push('u.banned_at IS NOT NULL')
  else if (status === 'unclaimed') { where.push('u.password_hash = ?'); args.push(UNCLAIMED) }
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
    const parts = [`u.name LIKE ? ESCAPE '\\'`, `u.handle LIKE ? ESCAPE '\\'`]
    args.push(like, like)
    if (/^\d{1,9}$/.test(q)) { parts.push('u.id = ?'); args.push(Number(q)) }
    where.push(`(${parts.join(' OR ')})`)
  }
  const w = ` WHERE ${where.join(' AND ')}`
  const db = getDb()
  const now = Math.floor(Date.now() / 1000)
  const total = (db.prepare(`SELECT COUNT(*) c FROM users u${w}`).get(...args) as { c: number }).c
  const items = db.prepare(`
    SELECT u.id, u.handle, u.name, u.created_at, u.banned_at,
      (u.password_hash = ?) AS unclaimed,
      (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS sessions,
      (SELECT COUNT(*) FROM works x WHERE x.user_id = u.id) AS works_total
    FROM users u${w} ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?`).all(UNCLAIMED, now, ...args, limit, (page - 1) * limit) as AdminUser[]
  return { items, total, pages: Math.max(1, Math.ceil(total / limit)) }
}
