import Link from 'next/link'
import type { Metadata } from 'next'
import PublicationButton from '@/components/admin/PublicationButton'
import { requireAdmin } from '@/lib/admin'
import { compact, PUBLICATION, rub, STATUS, tint, type Status } from '@/lib/format'
import { adminListWorks } from '@/lib/works'

export const metadata: Metadata = { title: 'Произведения: админ-панель' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '')
const field = 'border border-white/20 bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-white/60'
const date = (t: number) => new Date(t * 1000).toLocaleDateString('ru-RU')

export default async function AdminWorks({ searchParams }: Props) {
  await requireAdmin()
  const sp = await searchParams
  const q = one(sp.q).trim().slice(0, 80), pub = one(sp.pub), status = one(sp.status)
  const page = Math.max(1, Math.floor(Number(one(sp.page))) || 1)
  const { items, total, pages } = adminListWorks({ q, pub, status, page })
  const href = (p: number) => `/admin/works?${new URLSearchParams({ ...(q && { q }), ...(pub && { pub }), ...(status && { status }), page: String(p) })}`
  const filtered = !!(q || pub || status)

  return (
    <>
      <h1 className="font-display text-4xl tracking-tight md:text-5xl">Произведения</h1>
      <p className="mt-3 text-sm text-white/50">{filtered ? 'Найдено' : 'Всего'}: {total}</p>

      <form method="get" className="mt-8 flex flex-wrap items-center gap-3">
        <input name="q" defaultValue={q} placeholder="Название, автор или №" aria-label="Поиск" className={`${field} w-full sm:w-72`} />
        <select name="pub" defaultValue={pub} aria-label="Публикация" className={`${field} bg-[#050608]`}>
          <option value="">Любая публикация</option>
          <option value="published">{PUBLICATION.published}</option>
          <option value="hidden">{PUBLICATION.hidden}</option>
        </select>
        <select name="status" defaultValue={status} aria-label="Статус продажи" className={`${field} bg-[#050608]`}>
          <option value="">Любой статус продажи</option>
          {(Object.keys(STATUS) as Status[]).map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}
        </select>
        <button type="submit" className="border border-white/40 px-5 py-2 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608]">НАЙТИ</button>
        {filtered && <Link href="/admin/works" className="ul text-xs tracking-[.2em] text-white/50 hover:text-white">СБРОСИТЬ</Link>}
      </form>

      {items.length ? (
        <ul className="mt-8 border-y border-white/10">
          {items.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 py-4 first:border-t-0">
              <Link href={`/admin/works/${w.id}`} className="relative h-20 w-16 shrink-0 overflow-hidden border border-white/15" style={tint(w.id)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {w.image && <img src={`/uploads/${w.image}-t.webp`} alt="" className="h-full w-full object-cover" />}
              </Link>
              <div className="min-w-[160px] flex-1">
                <Link href={`/admin/works/${w.id}`} className="ul text-base">{w.title}</Link>
                <p className="mt-1 text-xs text-white/50">№{w.id} · @{w.author_handle} · {date(w.created_at)}</p>
                <p className="mt-1 text-xs text-white/50">♥ {compact(w.likes_count)} · 👁 {compact(w.views_count)}</p>
              </div>
              <div className="min-w-[120px] text-xs leading-relaxed">
                <p className="text-white/80">{STATUS[w.status]}{w.price ? `: ${rub(w.price)}` : ''}</p>
                <p className={w.publication === 'hidden' ? 'text-[#ff9a9a]' : 'text-white/50'}>{PUBLICATION[w.publication]}</p>
                {w.author_banned_at && <p className="text-[#ff9a9a]">Автор заблокирован</p>}
              </div>
              <div className="flex items-center gap-5">
                <PublicationButton id={w.id} publication={w.publication} />
                <Link href={`/admin/works/${w.id}`} className="text-xs tracking-[.2em] text-white/70 transition-colors hover:text-white">ПРАВКА</Link>
              </div>
            </li>
          ))}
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
