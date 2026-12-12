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
      <section className="mt-14 max-w-xl border-t border-white/10 pt-8">
        <h2 className="text-xs uppercase tracking-[.2em] text-white/60">Резервная копия</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          ZIP-архив: база данных и все загруженные изображения. Скачивайте копию перед каждым обновлением сайта.
          В базе есть email-адреса и хеши паролей, поэтому храните архив в закрытом месте.
        </p>
        {/* обычная ссылка, не next/link: это скачивание файла */}
        <a href="/admin/backup" download className="mt-5 inline-block border border-white/20 px-5 py-3 text-xs tracking-[.2em] text-white/80 hover:border-white/50 hover:text-white">СКАЧАТЬ РЕЗЕРВНУЮ КОПИЮ</a>
      </section>
      <p className="mt-10 text-xs text-white/40">Разделы появятся по мере готовности: произведения, художники, пользователи.</p>
    </>
  )
}
