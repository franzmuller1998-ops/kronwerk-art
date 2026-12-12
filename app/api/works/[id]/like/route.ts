import { currentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { rateLimit } from '@/lib/rate'

export const dynamic = 'force-dynamic'

/** Переключает лайк. Один лайк на аккаунт: ключ (user_id, work_id) в БД, счётчик меняется в той же транзакции. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user) return Response.json({ error: 'auth' }, { status: 401 })
  if (!rateLimit(`like:${user.id}`, 40, 60_000)) return Response.json({ error: 'rate' }, { status: 429 })
  const id = Number((await params).id), db = getDb()
  if (!db.prepare('SELECT 1 FROM works w JOIN users u ON u.id = w.user_id WHERE w.id = ? AND w.publication = \'published\' AND u.banned_at IS NULL').get(id)) return Response.json({ error: 'not_found' }, { status: 404 })
  const toggle = db.transaction(() => {
    const del = db.prepare('DELETE FROM likes WHERE user_id = ? AND work_id = ?').run(user.id, id)
    if (del.changes) { db.prepare('UPDATE works SET likes_count = MAX(likes_count - 1, 0) WHERE id = ?').run(id); return false }
    db.prepare('INSERT INTO likes (user_id, work_id) VALUES (?,?)').run(user.id, id)
    db.prepare('UPDATE works SET likes_count = likes_count + 1 WHERE id = ?').run(id)
    return true
  })
  const liked = toggle()
  const { c } = db.prepare('SELECT likes_count c FROM works WHERE id = ?').get(id) as { c: number }
  return Response.json({ liked, likes: c })
}
