import { dayKey, getDb } from './db'
import type { Work } from './works'

// «Топ дня» = лайки за последние 24 ч × LIKE_WEIGHT + уникальные просмотры за сегодня.
// Если за день активности мало, места добирают работы с лучшими общими лайками, так что топ не бывает пустым.
const LIKE_WEIGHT = 5
const FRESH_SECONDS = 600 // снимок пересчитывается не чаще раза в 10 минут

export type TopItem = Work & { rank: number; score: number }

function compute(day: string, limit: number) {
  const db = getDb()
  const since = Math.floor(Date.now() / 1000) - 86400
  const rows = db.prepare(`
    SELECT w.id,
      (SELECT COUNT(*) FROM likes l WHERE l.work_id = w.id AND l.created_at >= ?) * ${LIKE_WEIGHT}
      + (SELECT COUNT(*) FROM views v WHERE v.work_id = w.id AND v.day = ?) AS score
    FROM works w JOIN users u ON u.id = w.user_id
    WHERE w.publication = 'published' AND u.banned_at IS NULL
    ORDER BY score DESC, w.likes_count DESC, w.created_at DESC, w.id DESC
    LIMIT ?`).all(since, day, limit) as { id: number; score: number }[]
  const at = Math.floor(Date.now() / 1000)
  const save = db.transaction(() => {
    db.prepare('DELETE FROM top_daily WHERE day = ?').run(day)
    const ins = db.prepare('INSERT INTO top_daily (day, rank, work_id, score, computed_at) VALUES (?,?,?,?,?)')
    rows.forEach((r, i) => ins.run(day, i + 1, r.id, r.score, at))
  })
  save()
}

export function getTop(day = dayKey(), limit = 4): TopItem[] {
  const db = getDb()
  const fresh = db.prepare('SELECT MAX(computed_at) t FROM top_daily WHERE day = ?').get(day) as { t: number | null }
  if (day === dayKey() && (!fresh.t || Date.now() / 1000 - fresh.t > FRESH_SECONDS)) compute(day, limit)
  return db.prepare(`
    SELECT w.*, u.name AS author_name, u.handle AS author_handle, t.rank, t.score
    FROM top_daily t JOIN works w ON w.id = t.work_id JOIN users u ON u.id = w.user_id
    WHERE t.day = ? AND w.publication = 'published' AND u.banned_at IS NULL ORDER BY t.rank LIMIT ?`).all(day, limit) as TopItem[]
}

/** Сбрасывает снимок «Топа дня» за сегодня: при следующем показе он пересчитается (после скрытия, удаления, блокировки). */
export const resetTop = () => getDb().prepare('DELETE FROM top_daily WHERE day = ?').run(dayKey())
