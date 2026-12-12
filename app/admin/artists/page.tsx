import Link from 'next/link'
import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/admin'
import { adminListArtists, type AdminArtist } from '@/lib/artists'

export const metadata: Metadata = { title: 'Художники: админ-панель' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '')
const field = 'border border-white/20 bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-white/60'
const date = (t: number) => new Date(t * 1000).toLocaleDateString('ru-RU')

function status(a: AdminArtist) {
  const now = Date.now() / 1000
  if (a.banned_at) return { text: 'Заблокирован', cls: 'text-[#ff9a9a]' }
  if (a.unclaimed) return a.invite_expires && a.invite_expires > now ? { text: 'Приглашён, ещё не входил', cls: 'text-[#f6d28b]' } : { text: 'Не входил, ссылки нет', cls: 'text-white/50' }
  return { text: 'Активен', cls: 'text-white/60' }
}

export default async function AdminArtists({ searchParams }: Props) {
  await requireAdmin()
  const sp = await searchParams
  const q = one(sp.q).trim().slice(0, 80)
  const page = Math.max(1, Math.floor(Number(one(sp.page))) || 1)
  const { items, total, pages } = adminListArtists({ q, page })
  const href = (p: number) => `/admin/artists?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight md:text-5xl">Художники</h1>
          <p className="mt-3 text-sm text-white/50">{q ? 'Найдено' : 'Всего'}: {total}</p>
        </div>
        <Link href="/admin/artists/new" className="border border-white/40 px-5 py-2.5 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608]">СОЗДАТЬ ПРОФИЛЬ</Link>
      </div>

      <form method="get" className="mt-8 flex flex-wrap items-center gap-3">
        <input name="q" defaultValue={q} placeholder="Имя или ник" aria-label="Поиск" className={`${field} w-full sm:w-72`} />
        <button type="submit" className="border border-white/40 px-5 py-2 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608]">НАЙТИ</button>
        {q && <Link href="/admin/artists" className="ul text-xs tracking-[.2em] text-white/50 hover:text-white">СБРОСИТЬ</Link>}
      </form>

      {items.length ? (
        <ul className="mt-8 border-y border-white/10">
          {items.map((a) => {
            const st = status(a)
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 py-4 first:border-t-0">
                <div className="min-w-[180px] flex-1">
                  <Link href={`/admin/artists/${a.id}`} className="ul text-base">{a.name}</Link>
                  <p className="mt-1 text-xs text-white/50">@{a.handle} · с {date(a.created_at)}</p>
                </div>
                <p className="min-w-[110px] text-xs text-white/60">{a.works_total} работ{a.works_hidden ? `, скрыто ${a.works_hidden}` : ''}</p>
                <p className={`min-w-[150px] text-xs ${st.cls}`}>{st.text}</p>
                <div className="flex items-center gap-5 text-xs tracking-[.2em]">
                  <Link href={`/admin/artists/${a.id}`} className="text-white/70 transition-colors hover:text-white">ПРАВКА</Link>
                  {!a.banned_at && <Link href={`/artists/${a.handle}`} className="text-white/50 transition-colors hover:text-white">НА САЙТЕ</Link>}
                </div>
              </li>
            )
          })}
        </ul>
      ) : <p className="mt-10 text-sm text-white/50">Ничего не найдено.</p>}

      {pages > 1 && (
        <nav className="mt-8 flex items-center gap-6 text-xs tracking-[.2em] text-white/60" aria-label="Страницы">
          {page > 1 ? <Link href={href(page - 1)} className="hover:text-white">← НАЗАД</Link> : <span className="opacity-30">← НАЗАД</span>}
          <span>{page} / {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="hover:text-white">ВПЕРЁД →</Link> : <span className="opacity-30">ВПЕРЁД →</span>}
        </nav>
      )}
    </>
  )
}
