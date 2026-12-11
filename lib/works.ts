import { getDb } from './db'
import type { Publication, Status } from './format'

export type Work = {
  id: number; user_id: number; title: string; description: string; technique: string; year: number | null
  size: string; image: string | null; ai_generated: number; status: Status; publication: Publication; price: number | null
  likes_count: number; views_count: number; created_at: number; author_name: string; author_handle: string
}

const SELECT = `SELECT w.*, u.name AS author_name, u.handle AS author_handle FROM works w JOIN users u ON u.id = w.user_id`
// Публичный сайт показывает только опубликованные работы.
const PUBLIC = `w.publication = 'published'`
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

export const getArtist = (handle: string) =>
  getDb().prepare('SELECT id, handle, name, bio, created_at FROM users WHERE handle = ?').get(handle) as
    | { id: number; handle: string; name: string; bio: string; created_at: number } | undefined

export const getContact = (userId: number) => (getDb().prepare('SELECT contact FROM users WHERE id = ?').get(userId) as { contact: string } | undefined)?.contact ?? ''
