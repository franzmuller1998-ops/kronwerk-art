import Link from 'next/link'
import type { Metadata } from 'next'
import ConfirmButton from '@/components/ConfirmButton'
import { adminBanUser, adminEndSessions, adminUnbanUser } from '@/app/admin/users/actions'
import { requireAdmin } from '@/lib/admin'
import { adminListUsers, USER_FILTERS, type AdminUser, type UserFilter } from '@/lib/users'

export const metadata: Metadata = { title: 'Пользователи: админ-панель' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '')
const field = 'border border-white/20 bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-white/60'
const date = (t: number) => new Date(t * 1000).toLocaleDateString('ru-RU')

function status(u: AdminUser) {
  if (u.banned_at) return { text: `Заблокирован ${date(u.banned_at)}`, cls: 'text-[#ff9a9a]' }
  if (u.unclaimed) return { text: 'Без пароля (ещё не входил)', cls: 'text-[#f6d28b]' }
  return { text: 'Активен', cls: 'text-white/60' }
}

function Actions({ u }: { u: AdminUser }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tracking-[.2em]">
      {u.sessions > 0 && (
        <form action={adminEndSessions}>
          <input type="hidden" name="id" value={u.id} />
          <ConfirmButton message={`Завершить все сессии @${u.handle}? Пользователю придётся войти заново.`} className="text-white/60 transition-colors hover:text-white">ЗАВЕРШИТЬ СЕССИИ</ConfirmButton>
        </form>
      )}
      {u.banned_at ? (
        <form action={adminUnbanUser}>
          <input type="hidden" name="id" value={u.id} />
          <button type="submit" className="text-[#9ae6b4] transition-colors hover:text-white">РАЗБЛОКИРОВАТЬ</button>
        </form>
      ) : (
        <form action={adminBanUser}>
          <input type="hidden" name="id" value={u.id} />
          <ConfirmButton message={`Заблокировать @${u.handle}? Вход закроется, сессии завершатся, работы пропадут с публичного сайта.`} className="text-white/60 transition-colors hover:text-[#ff9a9a]">ЗАБЛОКИРОВАТЬ</ConfirmButton>
        </form>
      )}
    </div>
  )
}

export default async function AdminUsers({ searchParams }: Props) {
  await requireAdmin()
  const sp = await searchParams
  const q = one(sp.q).trim().slice(0, 80), st = one(sp.status)
  const filter = Object.prototype.hasOwnProperty.call(USER_FILTERS, st) ? (st as UserFilter) : ''
  const page = Math.max(1, Math.floor(Number(one(sp.page))) || 1)
  const { items, total, pages } = adminListUsers({ q, status: filter, page })
  const href = (p: number) => `/admin/users?${new URLSearchParams({ ...(q && { q }), ...(filter && { status: filter }), page: String(p) })}`
  const filtered = !!(q || filter)

  return (
    <>
      <h1 className="font-display text-4xl tracking-tight md:text-5xl">Пользователи</h1>
      <p className="mt-3 text-sm text-white/50">{filtered ? 'Найдено' : 'Всего'}: {total}. Пароли и email здесь не показываются.</p>

      <form method="get" className="mt-8 flex flex-wrap items-center gap-3">
        <input name="q" defaultValue={q} placeholder="Имя, ник или №" aria-label="Поиск" className={`${field} w-full sm:w-72`} />
        <select name="status" defaultValue={filter} aria-label="Статус" className={`${field} bg-[#050608]`}>
          <option value="">Любой статус</option>
          {(Object.keys(USER_FILTERS) as UserFilter[]).map((k) => <option key={k} value={k}>{USER_FILTERS[k]}</option>)}
        </select>
        <button type="submit" className="border border-white/40 px-5 py-2 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608]">НАЙТИ</button>
        {filtered && <Link href="/admin/users" className="ul text-xs tracking-[.2em] text-white/50 hover:text-white">СБРОСИТЬ</Link>}
      </form>

      {items.length ? (
        <ul className="mt-8 border-y border-white/10">
          {items.map((u) => {
            const st = status(u)
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 py-4 first:border-t-0">
                <div className="min-w-[180px] flex-1">
                  <Link href={`/admin/artists/${u.id}`} className="ul text-base">{u.name}</Link>
                  <p className="mt-1 text-xs text-white/50">№{u.id} · @{u.handle} · с {date(u.created_at)}</p>
                </div>
                <p className={`min-w-[170px] text-xs ${st.cls}`}>{st.text}</p>
                <p className="min-w-[120px] text-xs text-white/60">{u.works_total} работ · {u.sessions} {u.sessions === 1 ? 'сессия' : 'сессий'}</p>
                <Actions u={u} />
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
