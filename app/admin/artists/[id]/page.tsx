import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import ArtistForm from '@/components/admin/ArtistForm'
import InvitePanel from '@/components/admin/InvitePanel'
import { requireAdmin } from '@/lib/admin'
import { getAdminArtist } from '@/lib/artists'
import { dateTime } from '@/lib/format'

export const metadata: Metadata = { title: 'Художник: админ-панель' }

export default async function AdminArtist({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const a = getAdminArtist(Number((await params).id))
  if (!a) notFound()
  const active = a.invite_expires && a.invite_expires > Date.now() / 1000 ? dateTime(a.invite_expires) : null
  return (
    <>
      <Link href="/admin/artists" className="ul text-xs tracking-[.2em] text-white/60 hover:text-white">← К СПИСКУ</Link>
      <h1 className="font-display mt-6 text-3xl tracking-tight md:text-4xl">{a.name}</h1>
      <p className="mt-2 text-sm text-white/50">@{a.handle} · с {dateTime(a.created_at)}{a.banned_at ? ' · заблокирован' : ''}</p>

      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <section>
          <h2 className="mb-4 text-xs uppercase tracking-[.2em] text-white/60">Профиль</h2>
          <ArtistForm mode="edit" a={{ id: a.id, name: a.name, handle: a.handle, contact: a.contact, bio: a.bio }} />
        </section>
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-xs uppercase tracking-[.2em] text-white/60">Работы</h2>
            <p className="text-sm text-white/60">Всего {a.works_total}{a.works_hidden ? `, из них скрыто ${a.works_hidden}` : ''}.</p>
            <div className="mt-3 flex flex-wrap gap-6 text-xs tracking-[.2em]">
              <Link href={`/admin/works?q=${encodeURIComponent(a.handle)}`} className="ul text-white/70 hover:text-white">РАБОТЫ В АДМИНКЕ</Link>
              {a.banned_at ? <span className="text-white/40">ПРОФИЛЬ СКРЫТ: ПОЛЬЗОВАТЕЛЬ ЗАБЛОКИРОВАН</span> : <Link href={`/artists/${a.handle}`} className="ul text-white/70 hover:text-white">ПРОФИЛЬ НА САЙТЕ</Link>}
            </div>
          </section>
          <section>
            <h2 className="mb-4 text-xs uppercase tracking-[.2em] text-white/60">Пригласительная ссылка</h2>
            <InvitePanel id={a.id} unclaimed={!!a.unclaimed && !a.banned_at} activeUntil={active} />
          </section>
        </div>
      </div>
    </>
  )
}
