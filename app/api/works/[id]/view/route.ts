import crypto from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { currentUser } from '@/lib/auth'
import { dayKey, getDb } from '@/lib/db'
import { clientIp, rateLimit } from '@/lib/rate'

export const dynamic = 'force-dynamic'
const BOT = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|curl|wget|python|axios/i

/** Уникальный просмотр: один зритель на работу в день. Автор своих просмотров не накручивает. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (BOT.test((await headers()).get('user-agent') ?? '')) return Response.json({ counted: false })
  if (!rateLimit(`view:${await clientIp()}`, 120, 60_000)) return Response.json({ counted: false }, { status: 429 })
  const id = Number((await params).id), db = getDb()
  const work = db.prepare('SELECT w.user_id FROM works w JOIN users u ON u.id = w.user_id WHERE w.id = ? AND w.publication = \'published\' AND u.banned_at IS NULL').get(id) as { user_id: number } | undefined
  if (!work) return Response.json({ error: 'not_found' }, { status: 404 })
  const user = await currentUser()
  if (user?.id === work.user_id) return Response.json({ counted: false })

  const jar = await cookies()
  let vid = jar.get('kw_vid')?.value
  if (!vid || !/^[\w-]{16,40}$/.test(vid)) {
    vid = crypto.randomBytes(16).toString('base64url')
    jar.set('kw_vid', vid, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 365 * 86400, secure: process.env.COOKIE_SECURE === 'true' })
  }
  const key = user ? `u${user.id}` : `v${vid}`
  const counted = db.transaction(() => {
    const r = db.prepare('INSERT OR IGNORE INTO views (work_id, viewer_key, day) VALUES (?,?,?)').run(id, key, dayKey())
    if (r.changes) db.prepare('UPDATE works SET views_count = views_count + 1 WHERE id = ?').run(id)
    return r.changes > 0
  })()
  return Response.json({ counted })
}
