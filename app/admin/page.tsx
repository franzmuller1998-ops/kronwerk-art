import { getDb } from '@/lib/db'
import { requireAdmin } from '@/lib/admin'

const one = (sql: string) => (getDb().prepare(sql).get() as { c: number }).c

export default async function AdminHome() {
  await requireAdmin()
  const db = getDb()
  const rows: [string, number][] = [
    ['Пользователей', one('SELECT COUNT(*) c FROM users')],
    ['Работ опубликовано', one(`SELECT COUNT(*) c FROM works WHERE publication = 'published'`)],
    ['Работ скрыто', one(`SELECT COUNT(*) c FROM works WHERE publication = 'hidden'`)],
    ['Версия схемы БД', db.pragma('user_version', { simple: true }) as number],
  ]
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight md:text-5xl">Обзор</h1>
      <dl className="mt-10 max-w-md divide-y divide-white/10 border-y border-white/10 text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex items-baseline justify-between py-3"><dt className="text-white/60">{k}</dt><dd className="tabular-nums">{v}</dd></div>)}
      </dl>
      <p className="mt-10 text-xs text-white/40">Разделы появятся по мере готовности: произведения, художники, пользователи.</p>
    </>
  )
}
