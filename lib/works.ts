import { getDb } from './db'
import { STATUS, type Publication, type Status } from './format'

export type Work = {
  id: number; user_id: number; title: string; description: string; technique: string; year: number | null
  size: string; image: string | null; ai_generated: number; status: Status; publication: Publication; price: number | null
  likes_count: number; views_count: number; created_at: number; author_name: string; author_handle: string; author_banned_at: number | null
}

const SELECT = `SELECT w.*, u.name AS author_name, u.handle AS author_handle, u.banned_at AS author_banned_at FROM works w JOIN users u ON u.id = w.user_id`
// Публичный сайт показывает только опубликованные работы незаблокированных авторов (во всех запросах есть JOIN users u).
const PUBLIC = `w.publication = 'published' AND u.banned_at IS NULL`
const ORDER = { new: 'w.created_at DESC, w.id DESC', likes: 'w.likes_count DESC, w.id DESC', views: 'w.views_count DESC, w.id DESC' } as const
export type Sort = keyof typeof ORDER
export const isSort = (s: unknown): s is Sort => typeof s === 'string' && s in ORDER

export function listWorks({ sort = 'new', sale = false, q = '', page = 1, limit = 24 }: { sort?: Sort; sale?: boolean; q?: string; page?: number; limit?: number }) {
  const where: string[] = [PUBLIC]
  const args: (string | number)[] = []
  if (sale) where.push(`w.status IN ('available','reserved')`)
  if (q) { where.push(`(w.title LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR u.handle LIKE ? ESCAPE '\\')`); const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`; args.push(like, like, like) }
  const w = ` WHERE ${where.join(' AND ')}`
  const db = getDb()
  const total = (db.prepare(`SELECT COUNT(*) c FROM works w JOIN users u ON u.id = w.user_id${w}`).get(...args) as { c: number }).c
  const items = db.prepare(`${SELECT}${w} ORDER BY ${ORDER[sort]} LIMIT ? OFFSET ?`).all(...args, limit, (page - 1) * limit) as Work[]
  return { items, total, pages: Math.max(1, Math.ceil(total / limit)) }
}

export const getWork = (id: number) => getDb().prepare(`${SELECT} WHERE w.id = ?`).get(id) as Work | undefined
export const latestWorks = (n: number) => getDb().prepare(`${SELECT} WHERE ${PUBLIC} ORDER BY w.created_at DESC, w.id DESC LIMIT ?`).all(n) as Work[]
/** includeHidden: только для кабинета автора; публичные страницы вызывают без него. */
export const worksByUser = (userId: number, includeHidden = false) => getDb().prepare(`${SELECT} WHERE w.user_id = ?${includeHidden ? '' : ` AND ${PUBLIC}`} ORDER BY w.created_at DESC, w.id DESC`).all(userId) as Work[]
export const hasLiked = (userId: number, workId: number) => !!getDb().prepare('SELECT 1 FROM likes WHERE user_id = ? AND work_id = ?').get(userId, workId)

/** Публичный профиль. Заблокированный пользователь не находится (страница отдаёт 404). */
export const getArtist = (handle: string) =>
  getDb().prepare('SELECT id, handle, name, bio, created_at FROM users WHERE handle = ? AND banned_at IS NULL').get(handle) as
    | { id: number; handle: string; name: string; bio: string; created_at: number } | undefined

export const getContact = (userId: number) => (getDb().prepare('SELECT contact FROM users WHERE id = ?').get(userId) as { contact: string } | undefined)?.contact ?? ''

/** Список для админки: все работы, в том числе скрытые. Поиск по названию, автору, нику или номеру работы. */
export function adminListWorks({ q = '', pub = '', status = '', page = 1, limit = 30 }: { q?: string; pub?: string; status?: string; page?: number; limit?: number }) {
  const where: string[] = []
  const args: (string | number)[] = []
  if (pub === 'published' || pub === 'hidden') { where.push('w.publication = ?'); args.push(pub) }
  if (Object.prototype.hasOwnProperty.call(STATUS, status)) { where.push('w.status = ?'); args.push(status) }
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
    const parts = [`w.title LIKE ? ESCAPE '\\'`, `u.name LIKE ? ESCAPE '\\'`, `u.handle LIKE ? ESCAPE '\\'`]
    args.push(like, like, like)
    if (/^\d{1,9}$/.test(q)) { parts.push('w.id = ?'); args.push(Number(q)) }
    where.push(`(${parts.join(' OR ')})`)
  }
  const w = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const db = getDb()
  const total = (db.prepare(`SELECT COUNT(*) c FROM works w JOIN users u ON u.id = w.user_id${w}`).get(...args) as { c: number }).c
  const items = db.prepare(`${SELECT}${w} ORDER BY ${ORDER.new} LIMIT ? OFFSET ?`).all(...args, limit, (page - 1) * limit) as Work[]
  return { items, total, pages: Math.max(1, Math.ceil(total / limit)) }
}
